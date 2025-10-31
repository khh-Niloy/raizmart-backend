import { IProduct, IVariant, ICreateVariant } from "./product.interface";
import { Product } from "./product.model";
import { generateSlug } from "../../utils/slug";
import { Types } from "mongoose";
import { createVariantFromSelections } from "../../utils/createVarients";
import { processAttributeImages } from "../../utils/attributeImages";
import { parsePagination, buildMeta } from "../../utils/pagination";
import { Category } from "../category/category.model";
import { Subcategory } from "../subcategory/subcategory.model";
import { SubSubCategory } from "../subSubCategory/subSubCategory.model";

const createProductService = async (
  body: Partial<IProduct> & { manualVariants?: ICreateVariant[] },
  files: Express.Multer.File[]
) => {
  const slug = generateSlug(body?.name || "");

  const searchTags = body?.searchTags
    ? (body.searchTags as unknown as string)
        .split(",")
        .map((tag: string) => tag.trim())
    : [];

  const brand = body?.brand ? new Types.ObjectId(body?.brand) : null;
  let category = body?.category ? new Types.ObjectId(body?.category) : null;
  let subCategory = body?.subCategory
    ? new Types.ObjectId(body?.subCategory)
    : null;
  let subSubCategory = body?.subSubCategory
    ? new Types.ObjectId(body?.subSubCategory)
    : null;

  // Optional: support multiple category mappings
  let categoryAssignments:
    | {
        category: Types.ObjectId;
        subCategory: Types.ObjectId;
        subSubCategory?: Types.ObjectId;
      }[]
    | undefined;
  const incomingAssignments = (body as any)?.categoryAssignments as
    | any[]
    | undefined;
  if (
    incomingAssignments &&
    Array.isArray(incomingAssignments) &&
    incomingAssignments.length > 0
  ) {
    categoryAssignments = incomingAssignments.map((m) => ({
      category: new Types.ObjectId(m.category),
      subCategory: new Types.ObjectId(m.subCategory),
      subSubCategory: m?.subSubCategory
        ? new Types.ObjectId(m.subSubCategory)
        : undefined,
    }));

    // Derive primary category fields from first mapping if not explicitly provided
    if (!category && categoryAssignments[0]?.category)
      category = categoryAssignments[0].category;
    if (!subCategory && categoryAssignments[0]?.subCategory)
      subCategory = categoryAssignments[0].subCategory;
    if (!subSubCategory && categoryAssignments[0]?.subSubCategory)
      subSubCategory = categoryAssignments[0].subSubCategory;
  }

  // Process attributes and handle image uploads
  const processedAttributes = processAttributeImages(
    body.attributes || [],
    files
  );

  // Collect product-level gallery images from files with fieldname starting with 'gallery'
  const galleryImages = (files || [])
    .filter((f) =>
      f.fieldname === "gallery" ||
      f.fieldname?.startsWith?.("gallery") ||
      f.fieldname === "galleryImages" ||
      f.fieldname?.startsWith?.("galleryImages")
    )
    .map((f) => f.path);

  // Create variants manually from provided selections (safely parse multipart strings)
  const manualVariants: IVariant[] = [];
  let incomingManual: any = (body as any)?.manualVariants;
  if (typeof incomingManual === "string") {
    try {
      incomingManual = JSON.parse(incomingManual);
    } catch (_e) {
      incomingManual = [];
    }
  }
  if (Array.isArray(incomingManual) && incomingManual.length > 0) {
    incomingManual.forEach((variantData: any) => {
      const variant = createVariantFromSelections(
        body.name || "",
        processedAttributes,
        variantData
      );
      manualVariants.push(variant);
    });
  }

  // If no manual variants provided and simple price/stock present, create a simple variant
  if (manualVariants.length === 0 && (body as any)?.price !== undefined) {
    const simplePrice = Number((body as any).price);
    const simpleStock = (body as any).stock !== undefined ? Number((body as any).stock) : 0;
    if (!Number.isNaN(simplePrice)) {
      const random = Math.floor(1000 + Math.random() * 9000);
      const sku = `${slug.substring(0, 3).toUpperCase()}-SMP-${random}`;
      manualVariants.push({
        sku,
        attributeCombination: [],
        finalPrice: simplePrice,
        stock: Number.isNaN(simpleStock) ? 0 : simpleStock,
        isActive: true,
      });
    }
  }

  const payload = {
    ...body,
    attributes: processedAttributes,
    variants: manualVariants, // Use manually created variants
    slug: slug,
    searchTags: searchTags,
    brand: brand,
    category: category,
    subCategory: subCategory,
    subSubCategory: subSubCategory,
    categoryAssignments,
    images: galleryImages,
    // persist simple fields too (optional)
    price: (body as any)?.price !== undefined ? Number((body as any).price) : undefined,
    stock: (body as any)?.stock !== undefined ? Number((body as any).stock) : undefined,
  };

  // Remove manualVariants from payload as it's not part of IProduct
  delete (payload as any).manualVariants;

  console.log("payload", payload);

  const product = await Product.create(payload);
  return product;
};

const getProductsService = async () => {
  try {
    const products = await Product.find()
      .populate("category")
      .populate("subCategory")
      .populate("brand")
      .sort({ createdAt: -1 });

    return products;
  } catch (error) {
    console.error("Error in getProductsService:", error);
    throw error;
  }
};

const getFeaturedProductsService = async () => {
  try {
    const products = await Product.find({ isFeatured: true })
      .populate("category")
      .populate("subCategory")
      .populate("brand")
      .sort({ createdAt: -1 });
    return products;
  } catch (error) {
    console.error("Error in getFeaturedProductsService:", error);
    throw error;
  }
};

type SlugQuery = {
  category?: string;
  subcategory?: string;
  subsubcategory?: string;
  page?: number | string;
  limit?: number | string;
  sort?: string;
};

const getProductsBySlugsService = async (query: SlugQuery) => {
  const {
    category: categorySlug,
    subcategory: subcategorySlug,
    subsubcategory: subSubCategorySlug,
  } = query;

  const { page, limit, skip, sort } = parsePagination(query);

  // Resolve chain
  let categoryId: Types.ObjectId | null = null;
  let subcategoryId: Types.ObjectId | null = null;
  let subSubCategoryId: Types.ObjectId | null = null;

  const context: any = {};

  if (categorySlug) {
    const category = await Category.findOne({ slug: categorySlug }).lean();
    if (!category) {
      const err: any = new Error("Category not found");
      err.status = 404;
      throw err;
    }
    categoryId = category._id as unknown as Types.ObjectId;
    context.category = {
      _id: category._id,
      name: category.name,
      slug: category.slug,
    };
  }

  if (subcategorySlug) {
    // Resolve subcategory; if categoryId is known, scope by it to disambiguate same slug under different categories
    const subcategory = await Subcategory.findOne(
      categoryId
        ? { slug: subcategorySlug, category: categoryId }
        : { slug: subcategorySlug }
    ).lean();
    if (!subcategory) {
      const err: any = new Error("Subcategory not found");
      err.status = 404;
      throw err;
    }
    // If provided category slug doesn't own this subcategory, don't throw.
    // We still allow matching through categoryAssignments later.
    subcategoryId = subcategory._id as unknown as Types.ObjectId;
    if (!categoryId)
      categoryId = subcategory.category as unknown as Types.ObjectId;
    context.subcategory = {
      _id: subcategory._id,
      name: subcategory.name,
      slug: subcategory.slug,
    };
  }

  if (subSubCategorySlug) {
    // Resolve sub-subcategory; if subcategoryId is known, scope by it to disambiguate
    const subSubCategory = await SubSubCategory.findOne(
      subcategoryId
        ? { slug: subSubCategorySlug, subcategory: subcategoryId }
        : { slug: subSubCategorySlug }
    ).lean();
    if (!subSubCategory) {
      const err: any = new Error("SubSubCategory not found");
      err.status = 404;
      throw err;
    }
    // Similarly, don't throw on hierarchy mismatch; assignments filter can still match.
    subSubCategoryId = subSubCategory._id as unknown as Types.ObjectId;
    if (!subcategoryId)
      subcategoryId = subSubCategory.subcategory as unknown as Types.ObjectId;
    context.subSubCategory = {
      _id: subSubCategory._id,
      name: subSubCategory.name,
      slug: subSubCategory.slug,
    };
  }

  // Build product filter by specificity across primary fields OR categoryAssignments
  const filter: any = {};
  const or: any[] = [];

  if (categoryId || subcategoryId || subSubCategoryId) {
    // Primary path
    const primary: any = {};
    if (categoryId) primary.category = categoryId;
    if (subcategoryId) primary.subCategory = subcategoryId;
    if (subSubCategoryId) primary.subSubCategory = subSubCategoryId;
    or.push(primary);

    // categoryAssignments path
    const mapped: any = {};
    if (categoryId) mapped["categoryAssignments.category"] = categoryId;
    if (subcategoryId)
      mapped["categoryAssignments.subCategory"] = subcategoryId;
    if (subSubCategoryId)
      mapped["categoryAssignments.subSubCategory"] = subSubCategoryId;
    or.push(mapped);
  }

  if (or.length > 0) {
    filter.$or = or;
  }

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate({ path: "category", select: "name slug" })
      .populate({ path: "subCategory", select: "name slug" })
      .populate({ path: "subSubCategory", select: "name slug" })
      .populate({ path: "brand", select: "name slug" })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  const meta = buildMeta(total, page, limit);

  return { items, meta, context };
};

const getProductByIdService = async (id: string) => {
  try {
    const product = await Product.findById(id)
      .populate("category")
      .populate("subCategory")
      .populate("subSubCategory")
      .populate("brand");

    if (!product) {
      throw new Error("Product not found");
    }

    return product;
  } catch (error) {
    console.error("Error in getProductByIdService:", error);
    throw error;
  }
};

type SearchQuery = {
  q: string;
  page?: number | string;
  limit?: number | string;
  sort?: string;
};

const searchProductsService = async (query: SearchQuery) => {
  const { q } = query;
  const { page, limit, skip, sort } = parsePagination(query);

  if (!q || !q.trim()) {
    const err: any = new Error("q is required");
    err.status = 400;
    throw err;
  }

  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const filter = { $or: [{ name: re }, { searchTags: re }] } as any;

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate({ path: "category", select: "name slug" })
      .populate({ path: "subCategory", select: "name slug" })
      .populate({ path: "subSubCategory", select: "name slug" })
      .populate({ path: "brand", select: "name slug" })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  const meta = buildMeta(total, page, limit);
  return { items, meta };
};

const getProductBySlugService = async (slug: string) => {
  try {
    const product = await Product.findOne({ slug })
      .populate({ path: "category" })
      .populate({ path: "subCategory" })
      .populate({ path: "subSubCategory" })
      .populate({ path: "brand" });

    if (!product) {
      const err: any = new Error("Product not found");
      err.status = 404;
      throw err;
    }

    return product;
  } catch (error) {
    console.error("Error in getProductBySlugService:", error);
    throw error;
  }
};

const updateProductService = async (
  id: string,
  body: Partial<IProduct> & { manualVariants?: ICreateVariant[] },
  files?: Express.Multer.File[]
) => {
  const product = await Product.findById(id);
  if (!product) {
    throw new Error("Product not found");
  }

  // Process attributes and handle image uploads if files are provided
  let processedAttributes = product.attributes;
  if (files && files.length > 0) {
    processedAttributes = processAttributeImages(
      body.attributes || product.attributes,
      files
    );
  }

  // Handle manual variants if provided
  let updatedVariants = product.variants;
  if (body.manualVariants && body.manualVariants.length > 0) {
    const manualVariants: IVariant[] = [];
    body.manualVariants.forEach((variantData) => {
      const variant = createVariantFromSelections(
        body.name || product.name,
        processedAttributes,
        variantData
      );
      manualVariants.push(variant);
    });
    updatedVariants = [...product.variants, ...manualVariants];
  }

  // If still no variants and simple price/stock provided, ensure one simple variant exists (replace or add)
  if (updatedVariants.length === 0 && (body as any)?.price !== undefined) {
    const simplePrice = Number((body as any).price);
    const simpleStock = (body as any).stock !== undefined ? Number((body as any).stock) : 0;
    if (!Number.isNaN(simplePrice)) {
      const random = Math.floor(1000 + Math.random() * 9000);
      const sku = `${(product.slug || "PRD").substring(0, 3).toUpperCase()}-SMP-${random}`;
      updatedVariants = [{
        sku,
        attributeCombination: [],
        finalPrice: simplePrice,
        stock: Number.isNaN(simpleStock) ? 0 : simpleStock,
        isActive: true,
      }];
    }
  }

  // Handle search tags
  const searchTags = body?.searchTags
    ? (body.searchTags as unknown as string)
        .split(",")
        .map((tag: string) => tag.trim())
    : product.searchTags;

  // Handle ObjectId conversions
  const brand = body?.brand ? new Types.ObjectId(body?.brand) : product.brand;
  let category = body?.category
    ? new Types.ObjectId(body?.category)
    : product.category;
  let subCategory = body?.subCategory
    ? new Types.ObjectId(body?.subCategory)
    : product.subCategory;
  let subSubCategory = body?.subSubCategory
    ? new Types.ObjectId(body?.subSubCategory)
    : product.subSubCategory;

  // Handle categoryAssignments if provided
  let categoryAssignments:
    | {
        category: Types.ObjectId;
        subCategory: Types.ObjectId;
        subSubCategory?: Types.ObjectId;
      }[]
    | undefined = product.categoryAssignments as any;
  const incomingAssignments = (body as any)?.categoryAssignments as
    | any[]
    | undefined;
  if (incomingAssignments && Array.isArray(incomingAssignments)) {
    categoryAssignments = incomingAssignments.map((m) => ({
      category: new Types.ObjectId(m.category),
      subCategory: new Types.ObjectId(m.subCategory),
      subSubCategory: m?.subSubCategory
        ? new Types.ObjectId(m.subSubCategory)
        : undefined,
    }));
    if (categoryAssignments.length > 0) {
      category = category || categoryAssignments[0].category;
      subCategory = subCategory || categoryAssignments[0].subCategory;
      subSubCategory = subSubCategory || categoryAssignments[0].subSubCategory;
    }
  }

  const updateData = {
    ...body,
    attributes: processedAttributes,
    variants: updatedVariants,
    searchTags: searchTags,
    brand: brand,
    category: category,
    subCategory: subCategory,
    subSubCategory: subSubCategory,
    categoryAssignments,
    // Replace gallery images if new ones uploaded under 'gallery'
    images: (files || [])
      .filter((f) =>
        f.fieldname === "gallery" ||
        f.fieldname?.startsWith?.("gallery") ||
        f.fieldname === "galleryImages" ||
        f.fieldname?.startsWith?.("galleryImages")
      )
      .map((f) => f.path).length > 0
      ? (files || [])
          .filter((f) =>
            f.fieldname === "gallery" ||
            f.fieldname?.startsWith?.("gallery") ||
            f.fieldname === "galleryImages" ||
            f.fieldname?.startsWith?.("galleryImages")
          )
          .map((f) => f.path)
      : product.images,
    price: (body as any)?.price !== undefined ? Number((body as any).price) : product.price,
    stock: (body as any)?.stock !== undefined ? Number((body as any).stock) : product.stock,
  };

  // Remove manualVariants from updateData as it's not part of IProduct
  delete (updateData as any).manualVariants;

  const updatedProduct = await Product.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  })
    .populate("category")
    .populate("subCategory")
    .populate("brand");

  return updatedProduct;
};

const toggleFeaturedService = async (id: string, isFeatured: boolean) => {
  const product = await Product.findByIdAndUpdate(
    id,
    { isFeatured },
    { new: true, runValidators: true }
  )
    .populate("category")
    .populate("subCategory")
    .populate("brand");

  if (!product) {
    throw new Error("Product not found");
  }

  return product;
};

export const productServices = {
  createProductService,
  getProductsService,
  getFeaturedProductsService,
  getProductsBySlugsService,
  searchProductsService,
  getProductByIdService,
  getProductBySlugService,
  updateProductService,
  toggleFeaturedService,
};
