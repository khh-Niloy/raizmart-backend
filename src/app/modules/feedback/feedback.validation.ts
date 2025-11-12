import { z } from "zod";

export const createFeedbackZodSchema = z.object({
  fullName: z.string().min(1, "Full name is required").trim(),
  phone: z.string().min(1, "Phone is required").trim(),
  email: z.string().email("Valid email is required").trim(),
  type: z.string().min(1, "Type is required").trim(),
  details: z.string().min(1, "Details is required").trim(),
});

