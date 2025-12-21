/* eslint-disable @typescript-eslint/no-explicit-any */
import { IProduct, IVariant, ICreateVariant } from "./product.interface";
import { Product } from "./product.model";
import { generateSlug } from "../../utils/slug";
import { PipelineStage, Types } from "mongoose";
import { createVariantFromSelections } from "../../utils/createVarients";
import { processAttributeImages } from "../../utils/attributeImages";
import { parsePagination, buildMeta } from "../../utils/pagination";
import { Category } from "../category/category.model";
import { Subcategory } from "../subcategory/subcategory.model";
import { SubSubCategory } from "../subSubCategory/subSubCategory.model";
import { Brand } from "../brand/brand.model";
import { logger } from "../../utils/logger";
import { Order } from "../order/order.model";

/**
 * Manual population helper to fix N+1 query problems
 * Fetches related data in batch and maps in memory (4 queries total instead of 1+3N)
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const populateProductRelations = async (products: any[]) => {
  if (!products || products.length === 0) return products;

  // Collect all unique IDs
  const categoryIds = new Set<string>();
  const subCategoryIds = new Set<string>();
  const subSubCategoryIds = new Set<string>();
  const brandIds = new Set<string>();

  products.forEach((p: any) => {
    if (p.category) categoryIds.add(String(p.category));
    if (p.subCategory) subCategoryIds.add(String(p.subCategory));
    if (p.subSubCategory) subSubCategoryIds.add(String(p.subSubCategory));
    if (p.brand) brandIds.add(String(p.brand));
  });

  // Batch fetch all related data in parallel (4 queries total)
  const [categories, subCategories, subSubCategories, brands] = await Promise.all([
    categoryIds.size > 0
      ? Category.find({ _id: { $in: Array.from(categoryIds) } })
          .select("name slug")
          .lean()
      : [],
    subCategoryIds.size > 0
      ? Subcategory.find({ _id: { $in: Array.from(subCategoryIds) } })
          .select("name slug")
          .lean()
      : [],
    subSubCategoryIds.size > 0
      ? SubSubCategory.find({ _id: { $in: Array.from(subSubCategoryIds) } })
          .select("name slug")
          .lean()
      : [],
    brandIds.size > 0
      ? Brand.find({ _id: { $in: Array.from(brandIds) } })
          .select("name slug")
          .lean()
      : [],
  ]);

  // Create lookup maps
  const categoryMap = new Map<string, any>();
  categories.forEach((c: any) => categoryMap.set(String(c._id), c));
  const subCategoryMap = new Map<string, any>();
  subCategories.forEach((s: any) => subCategoryMap.set(String(s._id), s));
  const subSubCategoryMap = new Map<string, any>();
  subSubCategories.forEach((s: any) => subSubCategoryMap.set(String(s._id), s));
  const brandMap = new Map<string, any>();
  brands.forEach((b: any) => brandMap.set(String(b._id), b));

  // Map relations in memory
  return products.map((p: any) => ({
    ...p,
    category: p.category ? categoryMap.get(String(p.category)) || p.category : p.category,
    subCategory: p.subCategory ? subCategoryMap.get(String(p.subCategory)) || p.subCategory : p.subCategory,
    subSubCategory: p.subSubCategory ? subSubCategoryMap.get(String(p.subSubCategory)) || p.subSubCategory : p.subSubCategory,
    brand: p.brand ? brandMap.get(String(p.brand)) || p.brand : p.brand,
  }));
};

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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const incomingAssignments = (body as any)?.categoryAssignments as
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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

  // Collect description images from files with fieldname 'descriptionImage' or 'descriptionImages'
  const descriptionImageFiles = (files || []).filter(
    (f) =>
      f.fieldname === "descriptionImage" ||
      f.fieldname === "descriptionImages" ||
      f.fieldname === "description_image" ||
      f.fieldname === "description_images" ||
      f.fieldname?.startsWith?.("descriptionImage") ||
      f.fieldname?.startsWith?.("descriptionImages")
  );
  const descriptionImages = descriptionImageFiles.length > 0
    ? descriptionImageFiles.map((f) => f.path)
    : undefined;

  // Get video link from body (allow empty string to clear video)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const video = (body as any)?.video && (body as any).video.trim() !== "" 
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ? (body as any).video 
    : undefined;

  // Create variants manually from provided selections (safely parse multipart strings)
  const manualVariants: IVariant[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let incomingManual: any = (body as any)?.manualVariants;
  if (typeof incomingManual === "string") {
    try {
      incomingManual = JSON.parse(incomingManual);
    } catch {
      incomingManual = [];
    }
  }
  if (Array.isArray(incomingManual) && incomingManual.length > 0) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    const rawPrice = (body as any).price;
    const numericPrice = Number(rawPrice);
    const isNumericPrice = !Number.isNaN(numericPrice);
    const simpleStock = (body as any).stock !== undefined ? Number((body as any).stock) : 0;
    const discountPct = (body as any)?.discount !== undefined ? Number((body as any).discount) : undefined;
    const hasValidDiscount = discountPct !== undefined && !Number.isNaN(discountPct) && discountPct >= 0 && discountPct <= 100;

    const random = Math.floor(1000 + Math.random() * 9000);
    const sku = `${slug.substring(0, 3).toUpperCase()}-SMP-${random}`;
    manualVariants.push({
      sku,
      attributeCombination: [],
      finalPrice: isNumericPrice ? numericPrice : String(rawPrice),
      discountPercentage: isNumericPrice && hasValidDiscount ? discountPct : undefined,
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      discountedPrice: isNumericPrice && hasValidDiscount ? Number((numericPrice * (1 - discountPct! / 100)).toFixed(2)) : undefined,
      stock: Number.isNaN(simpleStock) ? 0 : simpleStock,
      isActive: true,
    });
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
    descriptionImages: descriptionImages,
    video: video,
    // persist simple fields too (optional)
    price: (body as any)?.price !== undefined
      ? (!Number.isNaN(Number((body as any).price)) ? Number((body as any).price) : String((body as any).price))
      : undefined,
    stock: (body as any)?.stock !== undefined ? Number((body as any).stock) : undefined,
    // Persist simple discount fields
    discountPercentage: (body as any)?.discount !== undefined && !Number.isNaN(Number((body as any).discount))
      ? Number((body as any).discount)
      : undefined,
    discountedPrice: (body as any)?.discountedPrice !== undefined && !Number.isNaN(Number((body as any).discountedPrice))
      ? Number((body as any).discountedPrice)
      : ((body as any)?.price !== undefined && (body as any)?.discount !== undefined &&
        !Number.isNaN(Number((body as any).price)) && !Number.isNaN(Number((body as any).discount))
          ? Number((Number((body as any).price) * (1 - Number((body as any).discount) / 100)).toFixed(2))
          : undefined),
    isWarrantyAvailable: (body as any)?.isWarrantyAvailable !== undefined 
      ? (body as any).isWarrantyAvailable 
      : undefined,
  };

  // Remove manualVariants from payload as it's not part of IProduct
  delete (payload as any).manualVariants;

  logger.log("payload", payload);

  const product = await Product.create(payload);
  return product;
};

const getProductsService = async (query?: { page?: number | string; limit?: number | string; sort?: string; status?: string }) => {
  try {
    const { page, limit, skip, sort } = parsePagination(query || {});
    
    // Build filter
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: any = {};
    if (query?.status) {
      filter.status = query.status;
    }

    const [itemsRaw, total] = await Promise.all([
      Product.find(filter)
        .select("name slug category subCategory brand images descriptionImages price status isFeatured isTrending isNewArrival isBrandProduct createdAt")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    // Manual population to fix N+1 query problem (4 queries total instead of 1+3N)
    const items = await populateProductRelations(itemsRaw);

    const meta = buildMeta(total, page, limit);
    return { items, meta };
  } catch (error) {
    logger.error("Error in getProductsService:", error);
    throw error;
  }
};

const getNewArrivalsService = async () => {
  try {
    const productsRaw = await Product.find({
      isNewArrival: true,
      status: "active",
    })
      .select("name slug category subCategory brand images descriptionImages price status isFeatured isTrending isNewArrival isBrandProduct createdAt")
      .sort({ createdAt: -1 })
      .lean();

    // Manual population to fix N+1 query problem
    const products = await populateProductRelations(productsRaw);
    return products;
  } catch (error) {
    logger.error("Error in getNewArrivalsService:", error);
    throw error;
  }
};

const getFeaturedProductsService = async () => {
  try {
    const productsRaw = await Product.find({ 
      isFeatured: true,
      status: "active" // Only return active products
    })
      .select("name slug attributes category subCategory brand images descriptionImages price status isFeatured createdAt")
      .sort({ createdAt: -1 })
      .lean();

    // Manual population to fix N+1 query problem
    const products = await populateProductRelations(productsRaw);
    return products;
  } catch (error) {
    logger.error("Error in getFeaturedProductsService:", error);
    throw error;
  }
};

// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
interface SlugQuery {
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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const context: any = {};

  if (categorySlug) {
    const category = await Category.findOne({ slug: categorySlug }).lean();
    if (!category) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: any = {
    status: "active", // Only return active products
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const or: any[] = [];

  if (categoryId || subcategoryId || subSubCategoryId) {
    // Primary path
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const primary: any = {};
    if (categoryId) primary.category = categoryId;
    if (subcategoryId) primary.subCategory = subcategoryId;
    if (subSubCategoryId) primary.subSubCategory = subSubCategoryId;
    or.push(primary);

    // categoryAssignments path
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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

  const [itemsRaw, total] = await Promise.all([
    Product.find(filter)
      .select("name slug attributes category subCategory subSubCategory brand images descriptionImages price status isFeatured isTrending isNewArrival isBrandProduct createdAt")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  // Manual population to fix N+1 query problem
  const items = await populateProductRelations(itemsRaw);

  const meta = buildMeta(total, page, limit);

  return { items, meta, context };
};

const getProductByIdService = async (id: string) => {
  try {
    const productRaw = await Product.findById(id).lean();

    if (!productRaw) {
      throw new Error("Product not found");
    }

    // Manual population to fix N+1 query problem
    const [product] = await populateProductRelations([productRaw]);
    return product;
  } catch (error) {
    logger.error("Error in getProductByIdService:", error);
    throw error;
  }
};

// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
interface SearchQuery {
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
  const filter = { 
    $or: [{ name: re }, { searchTags: re }],
    status: "active" // Only return active products
  } as any;

  const [itemsRaw, total] = await Promise.all([
    Product.find(filter)
      .select("name slug category subCategory subSubCategory brand images descriptionImages price status isFeatured isTrending isNewArrival isBrandProduct createdAt")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  // Manual population to fix N+1 query problem
  const items = await populateProductRelations(itemsRaw);

  const meta = buildMeta(total, page, limit);
  return { items, meta };
};

const getProductBySlugService = async (slug: string) => {
  try {
    const productRaw = await Product.findOne({ 
      slug,
      status: "active" // Only return active products
    }).lean();

    if (!productRaw) {
      const err: any = new Error("Product not found");
      err.status = 404;
      throw err;
    }

    // Manual population to fix N+1 query problem
    const [product] = await populateProductRelations([productRaw]);
    return product;
  } catch (error) {
    logger.error("Error in getProductBySlugService:", error);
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

  // Handle slug regeneration if name is updated
  let slug = product.slug;
  if (body.name && body.name !== product.name) {
    slug = generateSlug(body.name);
  }

  // Handle search tags update
  let searchTags = product.searchTags;
  if (body?.searchTags !== undefined) {
    if (typeof body.searchTags === "string") {
      const tagsString = body.searchTags as string;
      searchTags = tagsString
        .split(",")
        .map((tag: string) => tag.trim())
        .filter((tag: string) => tag.length > 0);
    } else if (Array.isArray(body.searchTags)) {
      searchTags = body.searchTags;
    }
  }

  // Handle attributes update - replace if provided, otherwise keep existing
  let processedAttributes = body.attributes !== undefined 
    ? body.attributes 
    : product.attributes;
  
  // Process attribute images if files are provided
  if (files && files.length > 0 && processedAttributes.length > 0) {
    processedAttributes = processAttributeImages(
      processedAttributes,
      files
    );
  }

  // Handle variants update
  // Convert to plain objects to ensure Mongoose can properly update nested arrays
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let updatedVariants = product.variants.map((v: any) => 
    v.toObject ? v.toObject() : { ...v }
  ) as IVariant[];
  
  // First, handle variant status updates (by SKU) - partial updates
  const variantStatusUpdates = (body as any)?.variantStatusUpdates;
  if (variantStatusUpdates !== undefined && Array.isArray(variantStatusUpdates) && variantStatusUpdates.length > 0) {
    logger.log("\n=== PROCESSING VARIANT STATUS UPDATES ===");
    logger.log("variantStatusUpdates received:", JSON.stringify(variantStatusUpdates, null, 2));
    logger.log("Current product variants:", JSON.stringify(product.variants.map(v => ({ sku: v.sku, isActive: v.isActive })), null, 2));
    
    variantStatusUpdates.forEach((statusUpdate: { sku: string; isActive: boolean }) => {
      logger.log(`\nLooking for variant with SKU: "${statusUpdate.sku}"`);
      const variantIndex = updatedVariants.findIndex((v) => v.sku === statusUpdate.sku);
      logger.log(`Variant index found: ${variantIndex}`);
      
      if (variantIndex !== -1) {
        const oldVariant = updatedVariants[variantIndex];
        logger.log(`Before update - SKU: ${oldVariant.sku}, isActive: ${oldVariant.isActive}`);
        logger.log(`Updating to isActive: ${statusUpdate.isActive}`);
        
        // Update only the isActive field for the matching variant, preserving all other fields
        // Convert to plain object to ensure Mongoose can properly update it
        const oldVariantObj = (oldVariant as any).toObject ? (oldVariant as any).toObject() : oldVariant;
        const updatedVariant = {
          ...oldVariantObj,
          isActive: statusUpdate.isActive,
        };
        
        updatedVariants[variantIndex] = updatedVariant as IVariant;
        
        logger.log(`After update - SKU: ${updatedVariants[variantIndex].sku}, isActive: ${updatedVariants[variantIndex].isActive}`);
        logger.log(`Variant object type:`, typeof updatedVariants[variantIndex]);
      } else {
        logger.warn(`Variant with SKU "${statusUpdate.sku}" not found in product variants!`);
        logger.log("Available SKUs:", product.variants.map(v => v.sku));
      }
    });
    
    logger.log("\n=== FINAL UPDATED VARIANTS ===");
    logger.log(JSON.stringify(updatedVariants.map(v => ({ sku: v.sku, isActive: v.isActive })), null, 2));
  }
  
  // If manualVariants are provided, replace existing variants (full replacement)
  // IMPORTANT: This happens AFTER variantStatusUpdates, so if both are sent,
  // manualVariants will overwrite status updates. Status updates should be applied AFTER manualVariants.
  if (body.manualVariants !== undefined) {
    if (Array.isArray(body.manualVariants) && body.manualVariants.length > 0) {
      logger.log("\n=== PROCESSING MANUAL VARIANTS (FULL REPLACEMENT) ===");
      const manualVariants: IVariant[] = [];
      body.manualVariants.forEach((variantData) => {
        const variant = createVariantFromSelections(
          body.name || product.name,
          processedAttributes,
          variantData
        );
        manualVariants.push(variant);
      });
      updatedVariants = manualVariants; // Replace, don't append
      logger.log("Replaced variants with manualVariants. New count:", updatedVariants.length);
      
      // If variantStatusUpdates were also provided, re-apply them after manualVariants replacement
      if (variantStatusUpdates !== undefined && Array.isArray(variantStatusUpdates) && variantStatusUpdates.length > 0) {
        logger.log("\n=== RE-APPLYING VARIANT STATUS UPDATES AFTER MANUAL VARIANTS ===");
        variantStatusUpdates.forEach((statusUpdate: { sku: string; isActive: boolean }) => {
          const variantIndex = updatedVariants.findIndex((v) => v.sku === statusUpdate.sku);
          if (variantIndex !== -1) {
            updatedVariants[variantIndex] = {
              ...updatedVariants[variantIndex],
              isActive: statusUpdate.isActive,
            };
            logger.log(`Re-applied status update - SKU: ${statusUpdate.sku}, isActive: ${statusUpdate.isActive}`);
          }
        });
      }
    } else if (Array.isArray(body.manualVariants) && body.manualVariants.length === 0) {
      // Empty array means clear all variants
      updatedVariants = [];
    }
  }

  // If no variants exist and simple price/stock provided, create a simple variant
  if (updatedVariants.length === 0 && (body as any)?.price !== undefined) {
    const simplePrice = Number((body as any).price);
    const simpleStock = (body as any).stock !== undefined ? Number((body as any).stock) : 0;
    if (!Number.isNaN(simplePrice)) {
      const random = Math.floor(1000 + Math.random() * 9000);
      const currentSlug = slug || product.slug || "PRD";
      const sku = `${currentSlug.substring(0, 3).toUpperCase()}-SMP-${random}`;
      updatedVariants = [{
        sku,
        attributeCombination: [],
        finalPrice: simplePrice,
        stock: Number.isNaN(simpleStock) ? 0 : simpleStock,
        isActive: true,
      }];
    }
  }

  // Handle ObjectId conversions - only update if provided
  const brand = body?.brand !== undefined 
    ? (body.brand ? new Types.ObjectId(body.brand) : null)
    : product.brand;
  
  let category = body?.category !== undefined
    ? new Types.ObjectId(body.category)
    : product.category;
  
  let subCategory = body?.subCategory !== undefined
    ? new Types.ObjectId(body.subCategory)
    : product.subCategory;
  
  let subSubCategory = body?.subSubCategory !== undefined
    ? (body.subSubCategory ? new Types.ObjectId(body.subSubCategory) : undefined)
    : product.subSubCategory;

  // Handle categoryAssignments if provided
  let categoryAssignments = product.categoryAssignments as any;
  const incomingAssignments = (body as any)?.categoryAssignments;
  if (incomingAssignments !== undefined) {
    if (Array.isArray(incomingAssignments) && incomingAssignments.length > 0) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      categoryAssignments = incomingAssignments.map((m: any) => ({
        category: new Types.ObjectId(m.category),
        subCategory: new Types.ObjectId(m.subCategory),
        subSubCategory: m?.subSubCategory
          ? new Types.ObjectId(m.subSubCategory)
          : undefined,
      }));
      // Derive primary category fields from first mapping if not explicitly provided
      if (body?.category === undefined && categoryAssignments[0]?.category) {
        category = categoryAssignments[0].category;
      }
      if (body?.subCategory === undefined && categoryAssignments[0]?.subCategory) {
        subCategory = categoryAssignments[0].subCategory;
      }
      if (body?.subSubCategory === undefined && categoryAssignments[0]?.subSubCategory) {
        subSubCategory = categoryAssignments[0].subSubCategory;
      }
    } else if (Array.isArray(incomingAssignments) && incomingAssignments.length === 0) {
      // Empty array means clear assignments
      categoryAssignments = undefined;
    }
  }

  // Handle gallery images - replace if new ones uploaded, otherwise keep existing
  let galleryImages = product.images;
  const newGalleryFiles = (files || []).filter((f) =>
    f.fieldname === "gallery" ||
    f.fieldname?.startsWith?.("gallery") ||
    f.fieldname === "galleryImages" ||
    f.fieldname?.startsWith?.("galleryImages")
  );
  if (newGalleryFiles.length > 0) {
    galleryImages = newGalleryFiles.map((f) => f.path);
  }
  // If body.images provided (already transformed by Zod), honor it. Allows clearing when []
  if ((body as any)?.images !== undefined) {
    const bodyImages = (body as any).images as string[] | undefined;
    if (Array.isArray(bodyImages)) {
      galleryImages = bodyImages;
    } else if (bodyImages === undefined) {
      // ignore invalid shape silently (already validated), keep current
    }
  }

  // Handle description images update (multiple images)
  let descriptionImages = product.descriptionImages as string[] | undefined;
  const newDescriptionImageFiles = (files || []).filter(
    (f) =>
      f.fieldname === "descriptionImage" ||
      f.fieldname === "descriptionImages" ||
      f.fieldname === "description_image" ||
      f.fieldname === "description_images" ||
      f.fieldname?.startsWith?.("descriptionImage") ||
      f.fieldname?.startsWith?.("descriptionImages")
  );
  if (newDescriptionImageFiles.length > 0) {
    descriptionImages = newDescriptionImageFiles.map((f) => f.path);
  }
  // If body.descriptionImages provided (already transformed by Zod), honor it. Allows clearing when []
  if ((body as any)?.descriptionImages !== undefined) {
    const bodyDescriptionImages = (body as any).descriptionImages as string[] | undefined;
    if (Array.isArray(bodyDescriptionImages)) {
      descriptionImages = bodyDescriptionImages;
    } else if (bodyDescriptionImages === undefined) {
      // ignore invalid shape silently (already validated), keep current
    }
  }

  // Handle video link update (allow empty string to clear video)
  let video = product.video;
  if ((body as any)?.video !== undefined) {
    video = (body as any).video && (body as any).video.trim() !== "" 
      ? (body as any).video 
      : undefined;
  }

  // Handle simple price/stock - only update if provided
  let price = product.price as any;
  let stock = product.stock;
  if ((body as any)?.price !== undefined) {
    if ((body as any).price === null || (body as any).price === "") {
      price = undefined;
    } else if (!Number.isNaN(Number((body as any).price))) {
      price = Number((body as any).price);
    } else {
      price = String((body as any).price);
    }
  }
  if ((body as any)?.stock !== undefined) {
    stock = (body as any).stock !== null && (body as any).stock !== "" 
      ? Number((body as any).stock) 
      : undefined;
  }

  // Build update data object - only include fields that should be updated
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const updateData: any = {};

  // Always include these if they were calculated
  if (body.name !== undefined) updateData.name = body.name;
  if (slug !== product.slug) updateData.slug = slug;
  if (searchTags !== product.searchTags) updateData.searchTags = searchTags;
  if (body.description !== undefined) updateData.description = body.description;
  if (body.attributes !== undefined) updateData.attributes = processedAttributes;
  // Update variants if manualVariants or variantStatusUpdates are provided
  if (body.manualVariants !== undefined || (body as any)?.variantStatusUpdates !== undefined) {
    updateData.variants = updatedVariants;
    logger.log("\n=== SETTING UPDATE DATA VARIANTS ===");
    logger.log("updateData.variants count:", updatedVariants.length);
    logger.log("Variants with isActive:", JSON.stringify(updatedVariants.map(v => ({ sku: v.sku, isActive: v.isActive })), null, 2));
  }
  if (body.specifications !== undefined) updateData.specifications = body.specifications;
  // Update status (active/inactive) - used for soft delete/visibility control
  if (body.status !== undefined) updateData.status = body.status;
  if (body.isFeatured !== undefined) updateData.isFeatured = body.isFeatured;

  // Category fields
  if (body.category !== undefined) updateData.category = category;
  if (body.subCategory !== undefined) updateData.subCategory = subCategory;
  if (body.subSubCategory !== undefined) updateData.subSubCategory = subSubCategory;
  if (incomingAssignments !== undefined) updateData.categoryAssignments = categoryAssignments;

  // Reference fields
  if (body.brand !== undefined) updateData.brand = brand;

  // Image and media fields
  if (newGalleryFiles.length > 0 || (body as any)?.images !== undefined) updateData.images = galleryImages;
  if (newDescriptionImageFiles.length > 0 || (body as any)?.descriptionImages !== undefined) {
    updateData.descriptionImages = descriptionImages;
  }
  if ((body as any)?.video !== undefined) updateData.video = video;

  // Simple price/stock
  if ((body as any)?.price !== undefined) updateData.price = price;
  if ((body as any)?.stock !== undefined) updateData.stock = stock;
  // Flags
  if ((body as any)?.isFreeDelivery !== undefined) updateData.isFreeDelivery = (body as any).isFreeDelivery as boolean;
  if ((body as any)?.isWarrantyAvailable !== undefined) updateData.isWarrantyAvailable = (body as any).isWarrantyAvailable as boolean;

  // Simple discount fields
  if ((body as any)?.discount !== undefined && !Number.isNaN(Number((body as any).discount))) {
    updateData.discountPercentage = Number((body as any).discount);
  }
  if ((body as any)?.discountedPrice !== undefined) {
    const dp = Number((body as any).discountedPrice);
    if (!Number.isNaN(dp)) {
      updateData.discountedPrice = dp;
    } else if ((body as any)?.price !== undefined && (body as any)?.discount !== undefined &&
      !Number.isNaN(Number((body as any).price)) && !Number.isNaN(Number((body as any).discount))) {
      const p = Number((body as any).price);
      const d = Number((body as any).discount);
      updateData.discountedPrice = Number((p * (1 - d / 100)).toFixed(2));
    }
  }

  logger.log("\n=== FINAL UPDATE DATA ===");
  logger.log("updateData keys:", Object.keys(updateData));
  if (updateData.variants) {
    logger.log("updateData.variants count:", updateData.variants.length);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    logger.log("updateData.variants:", JSON.stringify(updateData.variants.map((v: any) => ({ sku: v.sku, isActive: v.isActive })), null, 2));
  }
  
  // If variants need to be updated, use $set to explicitly update the variants array
  // This ensures Mongoose properly updates nested array elements
  let updatedProduct;
  if (updateData.variants) {
    // Build the update object with $set for variants and other fields
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateQuery: any = {};
    
    // Use $set for variants to ensure proper array update
    updateQuery.$set = { variants: updateData.variants };
    
    // Add all other fields to $set as well
    const otherFields = { ...updateData };
    delete otherFields.variants;
    
    if (Object.keys(otherFields).length > 0) {
      updateQuery.$set = { ...updateQuery.$set, ...otherFields };
    }
    
    logger.log("\n=== UPDATE QUERY ===");
    logger.log("updateQuery keys:", Object.keys(updateQuery));
    if (updateQuery.$set?.variants) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      logger.log("updateQuery.$set.variants:", JSON.stringify(updateQuery.$set.variants.map((v: any) => ({ sku: v.sku, isActive: v.isActive })), null, 2));
    }
    
    const updatedProductRaw = await Product.findByIdAndUpdate(
      id,
      updateQuery,
      { new: true, runValidators: true }
    ).lean();
    
    // Manual population to fix N+1 query problem
    const [updatedProductPopulated] = updatedProductRaw ? await populateProductRelations([updatedProductRaw]) : [null];
    updatedProduct = updatedProductPopulated as any;
  } else {
    // No variants to update, proceed normally
    const updatedProductRaw = await Product.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).lean();
    
    // Manual population to fix N+1 query problem
    const [updatedProductPopulated] = updatedProductRaw ? await populateProductRelations([updatedProductRaw]) : [null];
    updatedProduct = updatedProductPopulated as any;
  }

  logger.log("\n=== SAVED PRODUCT VARIANTS ===");
  if (updatedProduct?.variants) {
    logger.log("Saved variants count:", updatedProduct.variants.length);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    logger.log("Saved variants:", JSON.stringify(updatedProduct.variants.map((v: any) => ({ sku: v.sku, isActive: v.isActive })), null, 2));
  }

  return updatedProduct;
};

const toggleFeaturedService = async (id: string, isFeatured: boolean) => {
  const productRaw = await Product.findByIdAndUpdate(
    id,
    { isFeatured },
    { new: true, runValidators: true }
  ).lean();

  if (!productRaw) {
    throw new Error("Product not found");
  }

  // Manual population to fix N+1 query problem
  const [product] = await populateProductRelations([productRaw]);
  return product;
};

const toggleFreeDeliveryService = async (id: string, isFreeDelivery: boolean) => {
  const productRaw = await Product.findByIdAndUpdate(
    id,
    { isFreeDelivery },
    { new: true, runValidators: true }
  ).lean();

  if (!productRaw) {
    throw new Error("Product not found");
  }

  // Manual population to fix N+1 query problem
  const [product] = await populateProductRelations([productRaw]);
  return product;
};

const toggleTrendingService = async (id: string, isTrending: boolean) => {
  const productRaw = await Product.findByIdAndUpdate(
    id,
    { isTrending },
    { new: true, runValidators: true }
  ).lean();

  if (!productRaw) {
    throw new Error("Product not found");
  }

  // Manual population to fix N+1 query problem
  const [product] = await populateProductRelations([productRaw]);
  return product;
};

const getBrandProductsService = async () => {
  try {
    const productsRaw = await Product.find({
      isBrandProduct: true,
      status: "active",
    })
      .select("name slug attributes category subCategory brand images descriptionImages price status isBrandProduct createdAt")
      .sort({ createdAt: -1 })
      .lean();

    // Manual population to fix N+1 query problem
    const products = await populateProductRelations(productsRaw);
    return products;
  } catch (error) {
    logger.error("Error in getBrandProductsService:", error);
    throw error;
  }
};

const toggleNewArrivalService = async (id: string, isNewArrival: boolean) => {
  const productRaw = await Product.findByIdAndUpdate(
    id,
    { isNewArrival },
    { new: true, runValidators: true }
  ).lean();

  if (!productRaw) {
    throw new Error("Product not found");
  }

  // Manual population to fix N+1 query problem
  const [product] = await populateProductRelations([productRaw]);
  return product;
};

const toggleBrandProductService = async (id: string, isBrandProduct: boolean) => {
  const productRaw = await Product.findByIdAndUpdate(
    id,
    { isBrandProduct },
    { new: true, runValidators: true }
  ).lean();

  if (!productRaw) {
    throw new Error("Product not found");
  }

  // Manual population to fix N+1 query problem
  const [product] = await populateProductRelations([productRaw]);
  return product;
};

const deleteProductService = async (id: string) => {
  try {
    const productRaw = await Product.findByIdAndUpdate(
      id,
      { status: "inactive" },
      { new: true, runValidators: true }
    ).lean();

    if (!productRaw) {
      throw new Error("Product not found");
    }

    // Manual population to fix N+1 query problem
    const [product] = await populateProductRelations([productRaw]);
    return product;
  } catch (error) {
    logger.error("Error in deleteProductService:", error);
    throw error;
  }
};

const getAllProductsStockService = async () => {
  const products = await Product.find()
    .select("name slug variants stock price status images attributes")
    .lean();

  const stockData = products.map((product) => {
    const hasVariants = product.variants && product.variants.length > 0;

    const baseData = {
      productId: product._id,
      productName: product.name,
      slug: product.slug,
      status: product.status,
    };

    if (hasVariants) {
      // For products with variants, return array of variants with stock and images
      return {
        ...baseData,
        variants: product.variants.map((variant) => {
          // Find images from color attribute if available
          let variantImages: string[] = [];
          
          if (variant.attributeCombination && product.attributes) {
            // Look for color attribute in the variant's combination
            const colorCombination = variant.attributeCombination.find(
              (attr) => attr.attributeType === "color"
            );
            
            if (colorCombination) {
              // Find the color attribute in product attributes
              const colorAttribute = product.attributes.find(
                (attr) => attr.type === "color"
              );
              
              if (colorAttribute) {
                // Find the matching value by attributeValue
                const matchingValue = colorAttribute.values.find(
                  (val) => val.value === colorCombination.attributeValue
                );
                
                if (matchingValue && matchingValue.images) {
                  variantImages = matchingValue.images;
                }
              }
            }
          }
          
          // Fallback to product-level images if no variant images found
          if (variantImages.length === 0 && product.images) {
            variantImages = product.images;
          }

          return {
            sku: variant.sku,
            stock: variant.stock || 0,
            price: variant.finalPrice || 0,
            images: variantImages,
            attributeCombination: (variant.attributeCombination || []).map((attr) => ({
              attributeName: attr.attributeName,
              attributeLabel: attr.attributeLabel,
            })),
          };
        }),
      };
    } else {
      // For products without variants, return simple stock with product images
      return {
        ...baseData,
        stock: product.stock !== undefined && product.stock !== null ? product.stock : 0,
        price: product.price || null,
        images: product.images || [],
      };
    }
  });

  return stockData;
};

interface ProductOrderSummaryCustomer {
  name?: string;
  email?: string;
  phone?: string;
}

interface ProductVariantOrderSummary {
  sku?: string;
  attributes?: Array<{
    attributeName?: string;
    attributeLabel?: string;
  }>;
  totalQuantity: number;
  totalOrders: number;
  customers: ProductOrderSummaryCustomer[];
}

interface ProductOrderSummary {
  _id?: string;
  productName?: string;
  productSlug?: string;
  images?: string[];
  totalQuantity: number;
  totalOrders: number;
  variants: ProductVariantOrderSummary[];
  customers: ProductOrderSummaryCustomer[];
}

const getProductOrderSummaryService = async (params?: {
  productId?: string;
  limit?: number;
  period?: "day" | "week" | "month";
  startDate?: string;
  endDate?: string;
  status?: string;
}): Promise<ProductOrderSummary[]> => {
  const { productId, limit, period, startDate, endDate, status } = params || {};

  // Build date/status filter
  const now = new Date();
  const filter: any = {};

  if (status && status.trim() !== "") {
    filter.status = status.trim().toLowerCase();
  }

  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) {
      const s = new Date(startDate);
      s.setHours(0, 0, 0, 0);
      filter.createdAt.$gte = s;
    }
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = e;
    }
  } else if (period) {
    const start = new Date(now);
    if (period === "day") {
      start.setHours(0, 0, 0, 0);
    } else if (period === "week") {
      const day = start.getDay();
      start.setDate(start.getDate() - day);
      start.setHours(0, 0, 0, 0);
    } else if (period === "month") {
      start.setFullYear(start.getFullYear(), start.getMonth(), 1);
      start.setHours(0, 0, 0, 0);
    }
    filter.createdAt = { $gte: start };
  }

  if (productId) {
    try {
      filter["items.productId"] = new Types.ObjectId(productId);
    } catch {
      // If invalid ObjectId, simply don't match anything
      return [];
    }
  }

  // Fetch delivered orders with relevant fields only
  const orders = await Order.find(filter)
    .select("items customer createdAt order_slug totals")
    .lean();

  // Aggregate per product
  const productMap = new Map<
    string,
    {
      productId: string;
      productName?: string;
      productSlug?: string;
      images: string[];
      totalQuantity: number;
      totalOrders: number;
      variants: Map<
        string,
        {
          sku?: string;
          attributes?: Array<{ attributeName?: string; attributeLabel?: string }>;
          totalQuantity: number;
          totalOrders: number;
          customers: Map<string, ProductOrderSummaryCustomer>;
        }
      >;
      customers: Map<string, ProductOrderSummaryCustomer>;
    }
  >();

  const makeCustomerKey = (customer: any): string => {
    return [
      (customer?.fullName || customer?.name || "").toString().toLowerCase(),
      (customer?.email || "").toString().toLowerCase(),
      (customer?.phone || "").toString(),
    ].join("|");
  };

  orders.forEach((order: any) => {
    const customerRaw = order.customer || {};
    const customer: ProductOrderSummaryCustomer = {
      name: customerRaw.fullName || customerRaw.name,
      email: customerRaw.email,
      phone: customerRaw.phone,
    };
    const customerKey = makeCustomerKey(customerRaw);

    if (!Array.isArray(order.items)) return;

    order.items.forEach((item: any) => {
      if (!item?.productId) return;

      const pid = String(item.productId);
      const qty = Number(item.quantity) || 0;

      if (!productMap.has(pid)) {
        productMap.set(pid, {
          productId: pid,
          productName: item.productName,
          productSlug: item.productSlug,
          images: Array.isArray(item.images) ? item.images : [],
          totalQuantity: 0,
          totalOrders: 0,
          variants: new Map(),
          customers: new Map(),
        });
      }

      const product = productMap.get(pid)!;
      product.totalQuantity += qty;
      product.totalOrders += 1;

      if (customerKey) {
        product.customers.set(customerKey, customer);
      }

      const skuKey = item.sku || "NO_SKU";
      if (!product.variants.has(skuKey)) {
        product.variants.set(skuKey, {
          sku: item.sku,
          attributes: Array.isArray(item.attributes) ? item.attributes : [],
          totalQuantity: 0,
          totalOrders: 0,
          customers: new Map<string, ProductOrderSummaryCustomer>(),
        });
      }

      const variant = product.variants.get(skuKey)!;
      variant.totalQuantity += qty;
      variant.totalOrders += 1;
      if (customerKey) {
        variant.customers.set(customerKey, customer);
      }
    });
  });

  const summaries: ProductOrderSummary[] = Array.from(productMap.values()).map(
    (p) => ({
      _id: p.productId,
      productName: p.productName,
      productSlug: p.productSlug,
      images: p.images,
      totalQuantity: p.totalQuantity,
      totalOrders: p.totalOrders,
      variants: Array.from(p.variants.values()).map((v) => ({
        sku: v.sku,
        attributes: v.attributes,
        totalQuantity: v.totalQuantity,
        totalOrders: v.totalOrders,
        customers: Array.from(v.customers.values()),
      })),
      customers: Array.from(p.customers.values()),
    })
  );

  // Sort by totalQuantity desc (most ordered products first)
  summaries.sort((a, b) => b.totalQuantity - a.totalQuantity);

  if (limit && limit > 0) {
    return summaries.slice(0, limit);
  }

  return summaries;
};

export const productServices = {
  createProductService,
  getProductsService,
  getNewArrivalsService,
  getFeaturedProductsService,
  getBrandProductsService,
  getTrendingProductsService: async () => {
    try {
      const productsRaw = await Product.find({
        isTrending: true,
        status: "active",
      })
        .select("name attributes slug category subCategory brand images descriptionImages price status isTrending createdAt")
        .sort({ createdAt: -1 })
        .lean();

      // Manual population to fix N+1 query problem
      const products = await populateProductRelations(productsRaw);
      return products;
    } catch (error) {
      logger.error("Error in getTrendingProductsService:", error);
      throw error;
    }
  },
  getProductsBySlugsService,
  searchProductsService,
  getProductByIdService,
  getProductBySlugService,
  updateProductService,
  toggleFeaturedService,
  toggleFreeDeliveryService,
  toggleTrendingService,
  toggleNewArrivalService,
  toggleBrandProductService,
  deleteProductService,
  getAllProductsStockService,
  getProductOrderSummaryService,
};

