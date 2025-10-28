import {
  IProduct,
  IVariant,
  ICreateVariant,
} from "./product.interface";
import { Product } from "./product.model";
import { generateSlug } from "../../utils/slug";
import { Types } from "mongoose";
import { createVariantFromSelections } from "../../utils/createVarients";
import { processAttributeImages } from "../../utils/attributeImages";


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
  const category = body?.category ? new Types.ObjectId(body?.category) : null;
  const subCategory = body?.subCategory
    ? new Types.ObjectId(body?.subCategory)
    : null;
  const subSubCategory = body?.subSubCategory
    ? new Types.ObjectId(body?.subSubCategory)
    : null;

  // Process attributes and handle image uploads
  const processedAttributes = processAttributeImages(
    body.attributes || [],
    files
  );

  // Create variants manually from provided selections
  const manualVariants: IVariant[] = [];
  if (body.manualVariants && body.manualVariants.length > 0) {
    body.manualVariants.forEach((variantData) => {
      const variant = createVariantFromSelections(
        body.name || "",
        processedAttributes,
        variantData
      );
      manualVariants.push(variant);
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
  };

  // Remove manualVariants from payload as it's not part of IProduct
  delete (payload as any).manualVariants;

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

  // Handle search tags
  const searchTags = body?.searchTags
    ? (body.searchTags as unknown as string)
        .split(",")
        .map((tag: string) => tag.trim())
    : product.searchTags;

  // Handle ObjectId conversions
  const brand = body?.brand ? new Types.ObjectId(body?.brand) : product.brand;
  const category = body?.category
    ? new Types.ObjectId(body?.category)
    : product.category;
  const subCategory = body?.subCategory
    ? new Types.ObjectId(body?.subCategory)
    : product.subCategory;
  const subSubCategory = body?.subSubCategory
    ? new Types.ObjectId(body?.subSubCategory)
    : product.subSubCategory;

  const updateData = {
    ...body,
    attributes: processedAttributes,
    variants: updatedVariants,
    searchTags: searchTags,
    brand: brand,
    category: category,
    subCategory: subCategory,
    subSubCategory: subSubCategory,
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
  getProductByIdService,
  updateProductService,
  toggleFeaturedService,
};
