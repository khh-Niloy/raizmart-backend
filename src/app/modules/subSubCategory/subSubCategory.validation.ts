import { z } from "zod";

export const updateSubSubCategoryZodSchema = z.object({
  name: z.string().optional(),
  image: z.string().optional(),
  subcategory: z.string().optional(),
});

export const createSubSubCategoryZodSchema = z.object({
  name: z.string().min(1, "SubSubCategory name is required"),
  subcategory: z.string().min(1, "Subcategory is required"),
  image: z.string().optional(),
  isActive: z.boolean().optional(),
});
