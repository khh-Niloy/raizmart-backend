import { IProduct, IVariant, IProductAttribute, ICreateVariant, TechAttributeTypes } from "./product.interface";
import { Product } from "./product.model";
import { generateSlug } from "../../utils/slug";
import { Types } from "mongoose";

// Generate SKU for manual variants
const generateSkuFromManualVariant = (productName: string, attributeSelections: any[]): string => {
  const namePrefix = productName.substring(0, 3).toUpperCase();
  const attributeValues = attributeSelections.map(attr => 
    attr.selectedValue.substring(0, 3).toUpperCase()
  ).join("-");
  
  return `${namePrefix}-${attributeValues}-${Date.now().toString().slice(-4)}`;
};

// Create variant from manual selections
const createVariantFromSelections = (
  productName: string,
  basePrice: number,
  attributes: IProductAttribute[],
  variantData: ICreateVariant
): IVariant => {
  const attributeCombination: any[] = [];
  let totalPriceModifier = 0;

  // Build attribute combination and calculate price
  variantData.attributeSelections.forEach(selection => {
    const attribute = attributes.find(attr => attr.type === selection.attributeType);
    if (attribute) {
      const selectedValue = attribute.values.find(val => val.value === selection.selectedValue);
      if (selectedValue) {
        attributeCombination.push({
          attributeName: attribute.name,
          attributeType: attribute.type,
          attributeValue: selectedValue.value,
          attributeLabel: selectedValue.label
        });
        totalPriceModifier += selectedValue.priceModifier;
      }
    }
  });

  const finalPrice = variantData.customPrice || (basePrice + totalPriceModifier);

  return {
    sku: generateSkuFromManualVariant(productName, variantData.attributeSelections),
    attributeCombination,
    finalPrice,
    stock: variantData.stock,
    isActive: true
  };
};

// Process uploaded images and organize by color attributes
const processAttributeImages = (attributes: IProductAttribute[], files: Express.Multer.File[]) => {
  return attributes.map(attribute => {
    if (attribute.type === TechAttributeTypes.COLOR) {
      return {
        ...attribute,
        values: attribute.values.map((value, valueIndex) => {
          // Find images for this color value
          const colorImages = files.filter(file => 
            file.fieldname.includes(`attributes[${attributes.indexOf(attribute)}][values][${valueIndex}][images]`)
          ).map(file => file.path); // Cloudinary URLs

          return {
            ...value,
            images: colorImages.length > 0 ? colorImages : value.images || []
          };
        })
      };
    }
    return attribute;
  });
};

const createProductService = async (
  body: Partial<IProduct> & { manualVariants?: ICreateVariant[] },
  files: Express.Multer.File[]
) => {
  const slug = generateSlug(body?.name || "");

  const searchTags = body?.searchTags ? 
    (body.searchTags as unknown as string).split(",").map((tag: string) => tag.trim()) : 
    [];

  const brand = body?.brand ? new Types.ObjectId(body?.brand) : null;
  const category = body?.category ? new Types.ObjectId(body?.category) : null;
  const subCategory = body?.subCategory ? new Types.ObjectId(body?.subCategory) : null;

  // Process attributes and handle image uploads
  const processedAttributes = processAttributeImages(body.attributes || [], files);

  // Create variants manually from provided selections
  const manualVariants: IVariant[] = [];
  if (body.manualVariants && body.manualVariants.length > 0) {
    body.manualVariants.forEach(variantData => {
      const variant = createVariantFromSelections(
        body.name || "",
        body.basePrice || 0,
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
  };

  // Remove manualVariants from payload as it's not part of IProduct
  delete (payload as any).manualVariants;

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
