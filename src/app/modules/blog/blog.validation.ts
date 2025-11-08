import { z } from "zod";

// Blog content validation schema for EditorJS structure
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const blogContentSchema = z.object({
  time: z.number().optional(),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  blocks: z.array(z.any()).min(1, "Blog content must have at least one block").optional(),
  version: z.string().optional(),
}).passthrough(); // Allow additional properties

// Create blog validation schema - handles FormData from frontend
export const createBlogZodSchema = z.object({
  title: z
    .string()
    .min(1, "Blog title is required")
    .max(200, "Blog title must be less than 200 characters")
    .trim(),
  category: z
    .string()
    .min(1, "Category is required")
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID format"),
  tags: z
    .string()
    .min(1, "Tags are required")
    .transform((val) => {
      try {
        const parsed = JSON.parse(val);
        if (Array.isArray(parsed)) {
          return parsed.filter((tag) => tag && tag.trim()).map((tag) => tag.trim());
        }
        // If not array, treat as comma-separated string
        return val.split(',').map((tag: string) => tag.trim()).filter((tag: string) => tag);
      } catch {
        // If not valid JSON, treat as comma-separated string
        return val.split(',').map((tag: string) => tag.trim()).filter((tag: string) => tag);
      }
    })
    .refine((tags) => Array.isArray(tags) && tags.length > 0, {
      message: "At least one tag is required",
    })
    .refine((tags) => Array.isArray(tags) && tags.length <= 10, {
      message: "Maximum 10 tags allowed",
    }),
  content: z
    .string()
    .min(1, "Blog content is required")
    .transform((val) => {
      try {
        const parsed = JSON.parse(val);
        // Accept any valid JSON object/array for content
        // EditorJS structure may vary, so we're flexible
        if (typeof parsed === 'object' && parsed !== null) {
          return parsed;
        }
        throw new Error("Content must be a valid JSON object or array");
      } catch (error) {
        if (error instanceof Error && error.message.includes("must be a valid JSON")) {
          throw error;
        }
        throw new Error("Invalid content format. Expected JSON string.");
      }
    }),
  status: z.enum(["active", "inactive"]).optional().default("active"),
  // createdAt and updatedAt are handled by mongoose timestamps, so we ignore them
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

// Update blog validation schema - handles FormData from frontend, all fields optional
export const updateBlogZodSchema = z.object({
  title: z
    .string()
    .min(1, "Blog title cannot be empty")
    .max(200, "Blog title must be less than 200 characters")
    .trim()
    .optional(),
  category: z
    .string()
    .min(1, "Category cannot be empty")
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID format")
    .optional(),
  tags: z
    .string()
    .optional()
    .transform((val) => {
      if (!val || val.trim() === "") return undefined;
      try {
        const parsed = JSON.parse(val);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter((tag) => tag && tag.trim()).map((tag) => tag.trim());
          return filtered.length > 0 ? filtered : undefined;
        }
        // If not array, treat as comma-separated string
        const tags = val.split(',').map((tag: string) => tag.trim()).filter((tag: string) => tag);
        return tags.length > 0 ? tags : undefined;
      } catch {
        // If not valid JSON, treat as comma-separated string
        const tags = val.split(',').map((tag: string) => tag.trim()).filter((tag: string) => tag);
        return tags.length > 0 ? tags : undefined;
      }
    })
    .refine((tags) => tags === undefined || (Array.isArray(tags) && tags.length > 0 && tags.length <= 10), {
      message: "Tags must be 1-10 items if provided",
    }),
  content: z
    .string()
    .optional()
    .transform((val) => {
      if (!val || val.trim() === "") return undefined;
      try {
        const parsed = JSON.parse(val);
        // Accept any valid JSON object/array for content (flexible structure)
        if (typeof parsed === 'object' && parsed !== null) {
          return parsed;
        }
        throw new Error("Content must be a valid JSON object or array");
      } catch (error) {
        if (error instanceof Error && error.message.includes("must be a valid JSON")) {
          throw error;
        }
        throw new Error("Invalid content format. Expected JSON string.");
      }
    }),
  status: z.enum(["active", "inactive"]).optional(),
  // createdAt and updatedAt are handled by mongoose timestamps, so we ignore them
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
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
