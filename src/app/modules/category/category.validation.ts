import { z } from "zod";

export const updateCategoryZodSchema = z.object({
  name: z.string().optional(),
  image: z.string().optional(),
});

export const createCategoryZodSchema = z.object({
  name: z.string().min(1, "Category name is required"),
  image: z.string().optional(),
});