import { z } from "zod";
import { TechAttributeTypes } from "./product.interface";

const attributeValueSchema = z.object({
  label: z.string().min(1, "Attribute value label is required"),
  value: z.string().min(1, "Attribute value is required"),
  colorCode: z.string().optional(), // Only for color attributes
  images: z.array(z.string()).optional(), // Only for color attributes
  priceModifier: z
    .string()
    .default("0")
    .transform((val) => {
      const num = parseFloat(val);
      if (isNaN(num)) {
        throw new Error("Price modifier must be a valid number");
      }
      return num;
    }),
  isDefault: z.boolean().optional().default(false)
});

const productAttributeSchema = z.object({
  name: z.string().min(1, "Attribute name is required"),
  type: z.enum(Object.values(TechAttributeTypes) as [string, ...string[]]),
  values: z.array(attributeValueSchema).min(1, "At least one attribute value is required"),
  isRequired: z.boolean().default(true),
  displayOrder: z.number().default(0)
});

const specificationSchema = z.object({
  key: z.string().min(1, "Specification key is required"),
  value: z.string().min(1, "Specification value is required"),
});

const manualVariantSchema = z.object({
  attributeSelections: z.array(z.object({
    attributeType: z.enum(Object.values(TechAttributeTypes) as [string, ...string[]]),
    selectedValue: z.string().min(1, "Selected value is required")
  })).min(1, "At least one attribute selection is required"),
  customPrice: z.number().optional(),
  stock: z.number().min(0, "Stock must be non-negative")
});

export const createProductZodSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  category: z.string().min(1, "Category is required"),
  subCategory: z.string().min(1, "Subcategory is required"),
  searchTags: z.string().optional(),
  brand: z.string().optional(),
  description: z.any().optional(),
  basePrice: z
    .string()
    .min(1, "Base price is required")
    .transform((val) => {
      const num = parseFloat(val);
      if (isNaN(num) || num <= 0) {
        throw new Error("Base price must be a valid positive number");
      }
      return num;
    }),
  attributes: z.array(productAttributeSchema).min(1, "At least one attribute is required"),
  manualVariants: z.array(manualVariantSchema).optional(),
  specifications: z
    .array(specificationSchema)
    .min(1, "At least one specification is required"),
  status: z.enum(["active", "inactive"]).optional(),
});
