import { z } from "zod";

export const createCouponZodSchema = z
  .object({
    code: z
      .string()
      .min(1, "Code is required")
      .transform((v) => v.toUpperCase()),
    discountType: z
      .string()
      .transform((v) => {
        const normalized = String(v || "").trim().toUpperCase();
        if (normalized.startsWith("PERC")) return "PERCENT";
        if (normalized.startsWith("FIX")) return "FIXED";
        return normalized;
      })
      .refine((v) => v === "PERCENT" || v === "FIXED", {
        message: 'Invalid option: expected one of "PERCENT"|"FIXED"',
      }),
    discountValue: z
      .union([z.string(), z.number()])
      .transform((val) => (typeof val === "string" ? Number(val) : val))
      .refine((v) => !Number.isNaN(v) && v >= 0, {
        message: "Discount value must be a non-negative number",
      }),
    startDate: z
      .union([z.string(), z.date()])
      .transform((v) => (typeof v === "string" ? new Date(v) : (v as Date))),
    endDate: z
      .union([z.string(), z.date()])
      .transform((v) => (typeof v === "string" ? new Date(v) : (v as Date))),
    description: z.string().optional(),
    status: z.enum(["active", "inactive"]).optional().default("active"),
  })
  // Ensure end date after start date
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must be after start date",
    path: ["endDate"],
  })
  // For percentage type, discountValue must be <= 100
  .refine(
    (data) => {
      if (data.discountType === "PERCENT") {
        return data.discountValue <= 100;
      }
      return true;
    },
    {
      message: "Percentage discount cannot exceed 100%",
      path: ["discountValue"],
    }
  );
