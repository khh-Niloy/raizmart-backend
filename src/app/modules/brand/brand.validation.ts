import { z } from "zod";

export const createBrandZodSchema = z.object({
  name: z.string().min(1, "Brand name is required"),
  image: z.string().optional(),
});

export const updateBrandZodSchema = z.object({
  name: z.string().optional(),
  image: z.string().optional(),
});
