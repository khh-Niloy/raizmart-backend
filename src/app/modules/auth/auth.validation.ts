import { z } from "zod";

export const resetPasswordZodSchema = z.object({
  email: z.string().email("Invalid email format"),
  newPassword: z.string().min(1, "Password is required"),
});

