import { z } from "zod";

// Blog content validation schema for EditorJS structure
const blogContentSchema = z.object({
  time: z.number().optional(),
  blocks: z.array(z.any()).min(1, "Blog content must have at least one block"),
  version: z.string().optional(),
});

// Create blog validation schema
export const createBlogZodSchema = z.object({
  blogTitle: z
    .string()
    .min(1, "Blog title is required")
    .max(200, "Blog title must be less than 200 characters")
    .trim(),
  category: z
    .string()
    .min(1, "Category is required")
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID format"),
  tags: z
    .array(z.string().min(1, "Tag cannot be empty").trim())
    .min(1, "At least one tag is required")
    .max(10, "Maximum 10 tags allowed"),
  image: z
    .string()
    .min(1, "Image is required")
    .url("Image must be a valid URL"),
  blogContent: blogContentSchema,
  status: z.enum(["active", "inactive"]).optional().default("active"),
});

// Update blog validation schema
export const updateBlogZodSchema = z.object({
  blogTitle: z
    .string()
    .min(1, "Blog title is required")
    .max(200, "Blog title must be less than 200 characters")
    .trim()
    .optional(),
  category: z
    .string()
    .min(1, "Category is required")
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID format")
    .optional(),
  tags: z
    .array(z.string().min(1, "Tag cannot be empty").trim())
    .min(1, "At least one tag is required")
    .max(10, "Maximum 10 tags allowed")
    .optional(),
  image: z
    .string()
    .min(1, "Image is required")
    .url("Image must be a valid URL")
    .optional(),
  blogContent: blogContentSchema.optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

// Blog query parameters validation schema
export const blogQueryZodSchema = z.object({
  page: z
    .string()
    .regex(/^\d+$/, "Page must be a number")
    .transform((val) => parseInt(val, 10))
    .refine((val) => val > 0, "Page must be greater than 0")
    .optional()
    .default(1),
  limit: z
    .string()
    .regex(/^\d+$/, "Limit must be a number")
    .transform((val) => parseInt(val, 10))
    .refine((val) => val > 0 && val <= 100, "Limit must be between 1 and 100")
    .optional()
    .default(10),
  status: z.enum(["active", "inactive"]).optional(),
  category: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID format")
    .optional(),
  search: z.string().min(1, "Search term cannot be empty").optional(),
  sortBy: z
    .enum(["createdAt", "updatedAt", "blogTitle"])
    .optional()
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

// Blog ID parameter validation schema
export const blogParamsZodSchema = z.object({
  id: z
    .string()
    .min(1, "Blog ID is required")
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid blog ID format"),
});

// Blog slug parameter validation schema
export const blogSlugParamsZodSchema = z.object({
  slug: z
    .string()
    .min(1, "Blog slug is required")
    .regex(/^[a-z0-9-]+$/, "Invalid slug format"),
});
