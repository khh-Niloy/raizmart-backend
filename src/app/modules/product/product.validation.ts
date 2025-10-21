import { z } from "zod";

const variantSchema = z.object({
  price: z
    .string()
    .min(1, "Price is required")
    .transform((val) => {
      const num = parseFloat(val);
      if (isNaN(num) || num <= 0) {
        throw new Error("Price must be a valid positive number");
      }
      return num;
    }),
  stock: z
    .string()
    .min(1, "Stock is required")
    .transform((val) => {
      const num = parseInt(val);
      if (isNaN(num) || num < 0) {
        throw new Error("Stock must be a valid non-negative number");
      }
      return num;
    }),
  colorName: z.string().min(1, "Color name is required"),
  colorCode: z.string().min(1, "Color code is required"),
  storage: z.string().optional(),
  region: z.string().optional(),
  type: z.string().optional(),
  network: z.string().optional(),
  image: z.string().optional(), // Single image URL
});

const specificationSchema = z.object({
  key: z.string().min(1, "Specification key is required"),
  value: z.string().min(1, "Specification value is required"),
});

export const createProductZodSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  category: z.string().min(1, "Category is required"),
  subCategory: z.string().min(1, "Subcategory is required"),
  searchTags: z.string().optional(),
  brand: z.string().optional(),
  description: z.any().optional(),
  variants: z.array(variantSchema).min(1, "At least one variant is required"),
  specifications: z
    .array(specificationSchema)
    .min(1, "At least one specification is required"),
  status: z.enum(["active", "inactive"]).optional(),
});
