import { z } from "zod";

export const userCreateZodSchema = z
  .object({
    name: z
      .string({ message: "Name must be string" })
      .min(2, { message: "Name must be at least 2 characters long." })
      .max(50, { message: "Name cannot exceed 50 characters." }),
    email: z
      .string({ message: "Email must be string" })
      .email({ message: "Invalid email address format." })
      .min(5, { message: "Email must be at least 5 characters long." })
      .max(100, { message: "Email cannot exceed 100 characters." })
      .optional(),
    phone: z
      .string({ message: "Phone Number must be string" })
      .regex(/^(?:\+8801\d{9}|01\d{9}|\+?\d{10,15})$/, {
        message:
          "Phone number must be valid. Example: +8801XXXXXXXXX, 01XXXXXXXXX or E.164 format.",
      })
      .optional(),
    password: z
      .string({ message: "Password must be string" }),
    confirmPassword: z
      .string({ message: "Confirm password must be string" })
  })
  .refine((data) => !!data.email || !!data.phone, {
    message: "Either email or phone is required",
    path: ["email"],
  });

// export const udpateUserZodSchema = z.object({
//   name: z
//     .string({ invalid_type_error: "Name must be string" })
//     .min(2, { message: "Name must be at least 2 characters long." })
//     .max(50, { message: "Name cannot exceed 50 characters." }).optional(),
//   phone: z
//     .string({ invalid_type_error: "Phone Number must be string" })
//     .regex(/^(?:\+8801\d{9}|01\d{9})$/, {
//       message:
//         "Phone number must be valid for Bangladesh. Format: +8801XXXXXXXXX or 01XXXXXXXXX",
//     })
//     .optional(),
//   address: z
//     .string({ invalid_type_error: "Address must be string" })
//     .max(200, { message: "Address cannot exceed 200 characters." })
//     .optional(),
//   role: z.enum(Object.values(Role) as [string]).optional(),
//   isDeleted: z
//     .boolean({ invalid_type_error: "isDeleted must be true or false" })
//     .optional(),
//   isVerified: z
//     .boolean({ invalid_type_error: "isVerified must be true or false" })
//     .optional(),
//   isActive: z.enum(Object.values(isActive) as [string]).optional(),
// });
