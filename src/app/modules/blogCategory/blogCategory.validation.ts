import { z } from "zod";

export const createBlogCategoryZodSchema = z.object({
  name: z.string().min(1, "Name is required").trim(),
});

// Update blog category schema - all fields optional for flexible updates
export const updateBlogCategoryZodSchema = z.object({
  name: z.string().min(1, "Name cannot be empty").trim().optional(),
});

