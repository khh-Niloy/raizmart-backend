/* eslint-disable @typescript-eslint/no-explicit-any */
import { z } from "zod";
import { TechAttributeTypes } from "./product.interface";

const attributeValueSchema = z.object({
  label: z.string().min(1, "Attribute value label is required"),
  value: z.string().min(1, "Attribute value is required"),
  colorCode: z.string().optional(), // Only for color attributes
  images: z.array(z.string()).optional(), // Only for color attributes
  isDefault: z
    .string()
    .transform((val) => val === "true")
    .optional()
    .default(false)
});

const productAttributeSchema = z.object({
  name: z.string().min(1, "Attribute name is required"),
  type: z.enum(Object.values(TechAttributeTypes) as [string, ...string[]]),
  values: z.array(attributeValueSchema).min(1, "At least one attribute value is required"),
  isRequired: z
    .string()
    .transform((val) => val === "true")
    .optional()
    .default(true),
  displayOrder: z
    .string()
    .transform((val) => parseInt(val))
    .optional()
    .default(0)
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
  // Allow number or arbitrary non-empty string like "TBA"
  price: z.union([
    z.number().min(0, "Price must be a valid positive number"),
    z.string().min(1, "Price label must be non-empty"),
  ]),
  discountPercentage: z
    .union([z.string(), z.number()])
    .transform((val) => (typeof val === "string" ? Number(val) : val))
    .refine((v) => v === undefined || (!Number.isNaN(v) && v >= 0 && v <= 100), {
      message: "discountPercentage must be between 0 and 100",
    })
    .optional(),
  // Alias from frontend
  discount: z
    .union([z.string(), z.number()])
    .transform((val) => (typeof val === "string" ? Number(val) : val))
    .refine((v) => v === undefined || (!Number.isNaN(v) && v >= 0 && v <= 100), {
      message: "discount must be between 0 and 100",
    })
    .optional(),
  discountedPrice: z
    .union([z.string(), z.number()])
    .transform((val) => (typeof val === "string" ? Number(val) : val))
    .refine((v) => v === undefined || (!Number.isNaN(v) && v >= 0), {
      message: "discountedPrice must be a valid non-negative number",
    })
    .optional(),
  stock: z.number().min(0, "Stock must be a valid non-negative number")
}).transform((val) => {
  if (val.discountPercentage === undefined && val.discount !== undefined) {
    return { ...val, discountPercentage: val.discount };
  }
  return val;
});

export const createProductZodSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  category: z.string().min(1, "Category is required"),
  subCategory: z.string().min(1, "Subcategory is required"),
  subSubCategory: z.string().optional(),
  // Optional: JSON string of array of { category, subCategory, subSubCategory? }
  categoryAssignments: z
    .string()
    .transform((val) => {
      try {
        const parsed = JSON.parse(val);
        if (!Array.isArray(parsed)) return [];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return parsed.map((item: any, index: number) => {
          if (!item?.category || !item?.subCategory) {
            throw new Error(`categoryAssignments[${index}] missing category or subCategory`);
          }
          return {
            category: String(item.category),
            subCategory: String(item.subCategory),
            subSubCategory: item?.subSubCategory ? String(item.subSubCategory) : undefined,
          };
        });
      } catch {
        return [];
      }
    })
    .optional(),
  searchTags: z.string().optional(),
  brand: z.string().optional(),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  description: z.any().optional(),
  // Allow creating a product without attributes; accept either JSON string or array
  attributes: z
    .any()
    .transform((val) => {
      try {
        const parsed = typeof val === "string" ? JSON.parse(val) : val;
        if (!Array.isArray(parsed)) return [];
        return parsed.map((attr: any) => productAttributeSchema.parse(attr));
      } catch {
        return [];
      }
    })
    .optional(),
  manualVariants: z
    .string()
    .transform((val) => {
      try {
        const parsed = JSON.parse(val);
        if (!Array.isArray(parsed)) return [];
        // Validate each variant against the schema
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return parsed.map((variant: any, index: number) => {
          try {
            return manualVariantSchema.parse(variant);
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          } catch (error: any) {
            throw new Error(`Invalid variant at index ${index}: ${error.message}`);
          }
        });
      } catch {
        return [];
      }
    })
    .optional()
    .default("[]" as unknown as any),
  specifications: z
    .string()
    .transform((val) => {
      try {
        const parsed = JSON.parse(val);
        if (!Array.isArray(parsed)) return [];
        return parsed.map((spec: any) => specificationSchema.parse(spec));
      } catch {
        return [];
      }
    })
    .optional()
    .default("[]" as unknown as any),
  // Optional simple price/stock when no variants are used
  price: z.union([
    z.number().min(0, "price must be a non-negative number"),
    z.string().min(1, "price must be provided if sent"),
  ]).optional(),
  stock: z
    .union([z.string(), z.number()])
    .transform((val) => (typeof val === "string" ? Number(val) : val))
    .refine((v) => v === undefined || (!Number.isNaN(v) && v >= 0), {
      message: "stock must be a non-negative number",
    })
    .optional(),
  // Simple discount coming from frontend as 'discount'
  discount: z
    .union([z.string(), z.number()])
    .transform((val) => (typeof val === "string" ? Number(val) : val))
    .refine((v) => v === undefined || (!Number.isNaN(v) && v >= 0 && v <= 100), {
      message: "discount must be between 0 and 100",
    })
    .optional(),
  // Optional simple discounted price if frontend sends it
  discountedPrice: z
    .union([z.string(), z.number()])
    .transform((val) => (typeof val === "string" ? Number(val) : val))
    .refine((v) => v === undefined || (!Number.isNaN(v) && v >= 0), {
      message: "discountedPrice must be a valid non-negative number",
    })
    .optional(),
  status: z.enum(["active", "inactive"]).optional(),
  // Video link validation (URL format)
  video: z
    .union([z.string().url("Video must be a valid URL"), z.literal("")])
    .optional(), // Allow empty string to clear video
  isWarrantyAvailable: z
    .union([z.string(), z.boolean()])
    .transform((val) => {
      if (typeof val === "string") {
        return val === "true" || val === "1";
      }
      return val;
    })
    .optional(),
});

// Update Product Schema - All fields optional for partial updates
export const updateProductZodSchema = z.object({
  name: z.string().min(1, "Product name must be at least 1 character").optional(),
  category: z.string().min(1, "Category is required").optional(),
  subCategory: z.string().min(1, "Subcategory is required").optional(),
  subSubCategory: z.string().optional(),
  // Optional: JSON string of array of { category, subCategory, subSubCategory? }
  categoryAssignments: z
    .string()
    .transform((val) => {
      try {
        const parsed = JSON.parse(val);
        if (!Array.isArray(parsed)) return [];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return parsed.map((item: any, index: number) => {
          if (!item?.category || !item?.subCategory) {
            throw new Error(`categoryAssignments[${index}] missing category or subCategory`);
          }
          return {
            category: String(item.category),
            subCategory: String(item.subCategory),
            subSubCategory: item?.subSubCategory ? String(item.subSubCategory) : undefined,
          };
        });
      } catch {
        return [];
      }
    })
    .optional(),
  searchTags: z.string().optional(),
  brand: z.string().optional(),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  description: z.any().optional(),
  // Allow updating attributes; accept either JSON string or array
  attributes: z
    .any()
    .transform((val) => {
      try {
        const parsed = typeof val === "string" ? JSON.parse(val) : val;
        if (!Array.isArray(parsed)) return undefined;
        return parsed.map((attr: any) => productAttributeSchema.parse(attr));
      } catch {
        return undefined;
      }
    })
    .optional(),
  manualVariants: z
    .string()
    .transform((val) => {
      try {
        const parsed = JSON.parse(val);
        if (!Array.isArray(parsed)) return undefined;
        // Validate each variant against the schema
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return parsed.map((variant: any, index: number) => {
          try {
            return manualVariantSchema.parse(variant);
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          } catch (error: any) {
            throw new Error(`Invalid variant at index ${index}: ${error.message}`);
          }
        });
      } catch {
        return undefined;
      }
    })
    .optional(),
  specifications: z
    .string()
    .transform((val) => {
      try {
        const parsed = JSON.parse(val);
        if (!Array.isArray(parsed)) return undefined;
        return parsed.map((spec: any) => specificationSchema.parse(spec));
      } catch {
        return undefined;
      }
    })
    .optional(),
  // Optional simple price/stock when no variants are used
  price: z.union([
    z.number().min(0, "price must be a non-negative number"),
    z.string().min(1, "price must be provided if sent"),
  ]).optional(),
  stock: z
    .union([z.string(), z.number()])
    .transform((val) => (typeof val === "string" ? Number(val) : val))
    .refine((v) => v === undefined || (!Number.isNaN(v) && v >= 0), {
      message: "stock must be a non-negative number",
    })
    .optional(),
  // Simple discount update (same rules)
  discount: z
    .union([z.string(), z.number()])
    .transform((val) => (typeof val === "string" ? Number(val) : val))
    .refine((v) => v === undefined || (!Number.isNaN(v) && v >= 0 && v <= 100), {
      message: "discount must be between 0 and 100",
    })
    .optional(),
  status: z.enum(["active", "inactive"]).optional(),
  // Video link validation (URL format)
  video: z
    .union([z.string().url("Video must be a valid URL"), z.literal("")])
    .optional(), // Allow empty string to clear video
  // Description images (can be set directly or via file upload) - multiple images
  descriptionImages: z
    .union([z.string(), z.array(z.string())])
    .transform((val) => {
      try {
        if (Array.isArray(val)) return val;
        const parsed = JSON.parse(val);
        if (!Array.isArray(parsed)) return undefined;
        return parsed.map((v) => String(v));
      } catch {
        return undefined;
      }
    })
    .optional(),
  // Allow updating product-level gallery images via body (JSON string of string[])
  images: z
    .union([z.string(), z.array(z.string())])
    .transform((val) => {
      try {
        if (Array.isArray(val)) return val;
        const parsed = JSON.parse(val);
        if (!Array.isArray(parsed)) return undefined;
        return parsed.map((v) => String(v));
      } catch {
        return undefined;
      }
    })
    .optional(),
  isFeatured: z
    .union([z.string(), z.boolean()])
    .transform((val) => {
      if (typeof val === "string") {
        return val === "true" || val === "1";
      }
      return val;
    })
    .optional(),
  isFreeDelivery: z
    .union([z.string(), z.boolean()])
    .transform((val) => {
      if (typeof val === "string") {
        return val === "true" || val === "1";
      }
      return val;
    })
    .optional(),
  // Optional simple discounted price if frontend sends it
  discountedPrice: z
    .union([z.string(), z.number()])
    .transform((val) => (typeof val === "string" ? Number(val) : val))
    .refine((v) => v === undefined || (!Number.isNaN(v) && v >= 0), {
      message: "discountedPrice must be a valid non-negative number",
    })
    .optional(),
  isWarrantyAvailable: z
    .union([z.string(), z.boolean()])
    .transform((val) => {
      if (typeof val === "string") {
        return val === "true" || val === "1";
      }
      return val;
    })
    .optional(),
});
