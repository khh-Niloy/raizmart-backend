import { z } from "zod";

export const createOffersZodSchema = z.object({
  urlLinks: z.string().optional(), // Will be JSON string that gets parsed
  endAts: z.string().optional(), // Will be JSON string that gets parsed
});

export const updateOfferZodSchema = z.object({
  urlLink: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (!val || val === "") return true; // Allow empty string
        try {
          new URL(val); // Validate URL format
          return true;
        } catch {
          return false;
        }
      },
      { message: "Invalid URL format" }
    )
    .or(z.literal("")), // Allow empty string to clear
  endAt: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => {
        if (!val || val === "") return true; // Allow empty string
        const date = new Date(val);
        return !isNaN(date.getTime()); // Validate date format
      },
      { message: "Invalid date format. Use ISO 8601 format (e.g., 2024-12-31T23:59:59.000Z)" }
    ),
  status: z.enum(["active", "inactive"]).optional(),
  imageUrl: z.string().optional(), // For existing image URL (if not uploading new image)
});

