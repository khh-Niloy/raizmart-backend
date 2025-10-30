import { z } from "zod";

export const updateSubcategoryZodSchema = z.object({
  name: z.string().optional(),
  image: z.string().optional(),
  category: z.string().optional(),
});

export const createSubcategoryZodSchema = z.object({
  name: z.string().min(1, "Subcategory name is required"),
  category: z.string().min(1, "Category is required"),
  image: z.string().optional(),
});