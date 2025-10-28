import { IBrand } from "./brand.interface";
import { Brand } from "./brand.model";
import { Product } from "../product/product.model";
import { parsePagination, buildMeta } from "../../utils/pagination";

const createBrandService = async (payload: Partial<IBrand>) => {
  const { name } = payload;
  if (!name) {
    throw new Error("name is required");
  }
  const exists = await Brand.findOne({ name });
  if (exists) {
    throw new Error("Brand with this name already exists");
  }
  const brand = await Brand.create({ name });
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
    const err: any = new Error("brandName is required");
    err.status = 400;
    throw err;
  }

  // Case-insensitive exact match on name
  const nameRegex = new RegExp(`^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
  const brand = await Brand.findOne({ name: nameRegex }).lean();
  if (!brand) {
    const err: any = new Error("Brand not found");
    err.status = 404;
    throw err;
  }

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
  const context = { brand: { _id: brand._id, name: brand.name } } as any;

  return { items, meta, context };
};

const updateBrandService = async (id: string, payload: Partial<IBrand>) => {
  const { name } = payload;
  if (!name) {
    throw new Error("name is required");
  }
  
  // Check if brand exists
  const existingBrand = await Brand.findById(id);
  if (!existingBrand) {
    throw new Error("Brand not found");
  }
  
  // Check if another brand with the same name exists (excluding current brand)
  const duplicateBrand = await Brand.findOne({ 
    name, 
    _id: { $ne: id } 
  });
  if (duplicateBrand) {
    throw new Error("Brand with this name already exists");
  }
  
  const brand = await Brand.findByIdAndUpdate(
    id,
    { name },
    { new: true, runValidators: true }
  );
  return brand;
};

export const brandServices = {
  createBrandService,
  getBrandsService,
  updateBrandService,
};
