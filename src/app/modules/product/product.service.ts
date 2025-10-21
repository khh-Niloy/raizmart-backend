import { IProduct, IVariant } from "./product.interface";
import { Product } from "./product.model";
import { generateSlug } from "../../utils/slug";
import { generateSkuFromVariant } from "../../utils/sku";
import { Types } from "mongoose";

const createProductService = async (
  body: Partial<IProduct>,
  files: Express.Multer.File[]
) => {
  const processedVariants = body?.variants?.map(
    (variant: IVariant, index: number): IVariant => {
      // Find single image for this variant from req.files
      const variantImage =
        ((files as Express.Multer.File[]) || []).find((file) =>
          file.fieldname.startsWith(`variants[${index}][images]`)
        )?.path || ""; // Cloudinary URL or empty string

        // Generate SKU for this variant
        const sku = generateSkuFromVariant(body?.name || "", variant);

      return {
        ...variant,
        sku: sku,
        image: variantImage, // Single image per variant
      };
    }
  );

  const slug = generateSlug(body?.name || "");

  const searchTags = (body?.searchTags as unknown as string)
    .split(",")
    .map((tag: string) => tag.trim());

  const brand = body?.brand ? new Types.ObjectId(body?.brand) : null;
  const category = body?.category ? new Types.ObjectId(body?.category) : null;
  const subCategory = body?.subCategory ? new Types.ObjectId(body?.subCategory) : null;

  const payload = {
    ...body,
    variants: processedVariants,
    slug: slug,
    searchTags: searchTags,
    brand: brand,
    category: category,
    subCategory: subCategory,
  };

  const product = await Product.create(payload);
  return product;
};

const getProductsService = async () => {
  const products = await Product.find()
    .populate("category")
    .populate("subCategory")
    .populate("brand")
    .sort({ createdAt: -1 });
  return products;
};

export const productServices = {
  createProductService,
  getProductsService,
};
