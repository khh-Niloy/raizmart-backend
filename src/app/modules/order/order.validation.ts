import { z } from "zod";

const orderItemSchema = z.object({
  sku: z.string().min(1, "sku is required"),
  quantity: z.number().int().min(1, "quantity must be at least 1"),
});

export const createOrderZodSchema = z.object({
  customer: z.object({
    fullName: z.string().min(1, "fullName is required"),
    email: z
      .preprocess((val) => {
        if (typeof val !== "string") return val;
        const trimmed = val.trim();
        return trimmed === "" ? undefined : trimmed;
      }, z.string().email("valid email required").optional().nullable()),
    phone: z.string().min(1, "phone number is required"),
    division: z.string().optional(),
    district: z.string().optional(),
    thana: z.string().optional(),
    address: z.string().optional(),
    postalCode: z.string().optional(),
  }),
  payment: z.object({
    method: z.enum(["COD", "CARD", "BKASH", "NAGAD"] as [string, ...string[]]),
  }),
  delivery: z.object({
    method: z.enum(["COURIER", "STORE_PICKUP"] as [string, ...string[]]),
    division: z
      .string()
      .transform((v) => (v ?? "").trim().toLowerCase())
      .optional(),
    charge: z.number().min(0).optional(), // ignored, server computes
  }).superRefine((val, ctx) => {
    if (val.method === "COURIER") {
      if (!val.division || val.division.trim() === "") {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["division"], message: "division is required for COURIER" });
      }
    }
  }),
  cart: z.array(orderItemSchema).min(1, "cart must have at least one item"),
  coupon: z
    .object({ code: z.string().nullable().optional() })
    .optional()
    .default({ code: null }),
  idempotencyKey: z.string().min(8).optional(),
  clientReferenceId: z.string().optional(),
  notes: z.string().max(500).optional(),
});

export const updateOrderStatusZodSchema = z.object({
  status: z.enum(
    ["pending", "approved", "hold", "cancel", "sent_with_pathao", "sent_with_steadfast", "delivered", "return_pending", "returned"] as [string, ...string[]],
    {
      message: "Status must be one of: pending, approved, hold, cancel, sent_with_pathao, sent_with_steadfast, delivered, return_pending, returned",
    }
  ),
});

export const bulkUpdateOrderStatusZodSchema = z.object({
  orderIds: z.array(z.string()).min(1, "At least one order ID is required"),
  status: z.enum(
    ["pending", "approved", "hold", "cancel", "sent_with_pathao", "sent_with_steadfast", "delivered", "return_pending", "returned"] as [string, ...string[]],
    {
      message: "Status must be one of: pending, approved, hold, cancel, sent_with_pathao, sent_with_steadfast, delivered, return_pending, returned",
    }
  ),
});
