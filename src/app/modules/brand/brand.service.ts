import { IBrand } from "./brand.interface";
import { Brand } from "./brand.model";
import { Product } from "../product/product.model";
import { parsePagination, buildMeta } from "../../utils/pagination";
import { generateSlug } from "../../utils/slug";
import { logger } from "../../utils/logger";

const createBrandService = async (payload: Partial<IBrand>) => {
  const { name, image } = payload;
  logger.log("payload", payload);
  if (!name) {
    throw new Error("name is required");
  }
  const exists = await Brand.findOne({ name });
  logger.log("exists", exists);
  if (exists) {
    throw new Error("Brand with this name already exists");
  }
  const slug = generateSlug(name);
  const brand = await Brand.create({ name, slug, image });
  logger.log("brand", brand);
  return brand;
};

const getBrandsService = async (
  brandName: string,
  query?: { page?: number | string; limit?: number | string; sort?: string }
) => {
  const { page, limit, skip, sort } = parsePagination(query || {});

  // Accept either raw brand name or slug-like form ("apple-gadgets" -> "apple gadgets")
  const normalizedName = (brandName || "").replace(/-/g, " ").trim();
  if (!normalizedName) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const err: any = new Error("brandName is required");
    err.status = 400;
    throw err;
  }

  // Case-insensitive exact match on name
  const nameRegex = new RegExp(`^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
  const brand = await Brand.findOne({ name: nameRegex }).lean();
  if (!brand) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const err: any = new Error("Brand not found");
    err.status = 404;
    throw err;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: any = { brand: brand._id };

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate({ path: "category", select: "name slug" })
      .populate({ path: "subCategory", select: "name slug" })
      .populate({ path: "subSubCategory", select: "name slug" })
      .populate({ path: "brand", select: "name" })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  const meta = buildMeta(total, page, limit);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const context = { brand: { _id: brand._id, name: brand.name } } as any;

  return { items, meta, context };
};

const updateBrandService = async (id: string, payload: Partial<IBrand>) => {
  const { name } = payload;
  
  // If name provided, validate and ensure uniqueness
  if (name) {
    const existingBrand = await Brand.findById(id);
    if (!existingBrand) {
      throw new Error("Brand not found");
    }

    const duplicateBrand = await Brand.findOne({ 
      name, 
      _id: { $ne: id } 
    });
    if (duplicateBrand) {
      throw new Error("Brand with this name already exists");
    }
    // Update slug if name changed
    payload.slug = generateSlug(name);
  }
  
  const brand = await Brand.findByIdAndUpdate(
    id,
    payload,
    { new: true, runValidators: true }
  );
  return brand;
};

const getAllBrandsService = async (query?: { page?: number | string; limit?: number | string; sort?: string }) => {
  const { page, limit, skip, sort } = parsePagination(query || {});
  
  const [items, total] = await Promise.all([
    Brand.find()
      .select("name slug image createdAt")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Brand.countDocuments(),
  ]);

  const meta = buildMeta(total, page, limit);
  return { items, meta };
};

const deleteBrandService = async (id: string) => {
  const brand = await Brand.findByIdAndDelete(id);
  if (!brand) {
    throw new Error("Brand not found");
  }
  return brand;
};

export const brandServices = {
  createBrandService,
  getBrandsService,
  updateBrandService,
  getAllBrandsService,
  deleteBrandService,
};
