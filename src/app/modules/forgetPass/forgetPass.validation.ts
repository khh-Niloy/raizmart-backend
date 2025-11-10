import { z } from "zod";

export const createOTPZodSchema = z.object({
  email: z.string().email("Invalid email format").optional(),
});

export const verifyOTPZodSchema = z.object({
  email: z.string().email("Invalid email format").optional(),
  otp: z.string().min(6, "OTP must be 6 digits").max(6, "OTP must be 6 digits"),
});