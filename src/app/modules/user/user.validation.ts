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

export const updateUserZodSchema = z.object({
  name: z
    .string({ message: "Name must be string" })
    .min(2, { message: "Name must be at least 2 characters long." })
    .max(50, { message: "Name cannot exceed 50 characters." })
    .optional(),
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
});

export const createAdminZodSchema = z.object({
  name: z
    .string({ message: "Name must be string" })
    .min(2, { message: "Name must be at least 2 characters long." })
    .max(50, { message: "Name cannot exceed 50 characters." }),
  email: z
    .string({ message: "Email must be string" })
    .email({ message: "Invalid email address format." })
    .min(5, { message: "Email must be at least 5 characters long." })
    .max(100, { message: "Email cannot exceed 100 characters." }),
  password: z
    .string({ message: "Password must be string" })
    .min(6, { message: "Password must be at least 6 characters long." }),
  phone: z
    .string({ message: "Phone Number must be string" })
    .regex(/^(?:\+8801\d{9}|01\d{9}|\+?\d{10,15})$/, {
      message:
        "Phone number must be valid. Example: +8801XXXXXXXXX, 01XXXXXXXXX or E.164 format.",
    }),
});

export const updateRoleZodSchema = z.object({
  email: z
    .string({ message: "Email must be string" })
    .email({ message: "Invalid email address format." })
    .min(5, { message: "Email must be at least 5 characters long." })
    .max(100, { message: "Email cannot exceed 100 characters." }),
  role: z
    .string({ message: "Role must be string" })
    .refine((val) => val === "USER" || val === "ADMIN", {
      message: "Role must be either USER or ADMIN",
    }),
});
