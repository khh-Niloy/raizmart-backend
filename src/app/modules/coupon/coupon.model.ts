import { model, Schema } from "mongoose";
import { ICoupon } from "./coupon.interface";

const couponSchema = new Schema<ICoupon>(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    discountType: { type: String, enum: ["PERCENT", "FIXED", "FREE_DELIVERY"], required: true },
    discountValue: { type: Number, required: true, min: 0 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    description: { type: String },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============================================
// PERFORMANCE-OPTIMIZED INDEXES
// ============================================
// Critical indexes for coupon queries - DO NOT REMOVE

// Coupon code lookup (already unique, but explicit for query optimization)
// Note: unique: true on code field already creates an index
couponSchema.index({ code: 1 }, { unique: true });

// Active coupon validation (most common query - used during checkout)
// Compound index for efficient date range + status filtering
couponSchema.index({ status: 1, startDate: 1, endDate: 1 });

// Status-based queries (admin coupon management)
couponSchema.index({ status: 1, createdAt: -1 });

export const Coupon = model<ICoupon>("Coupon", couponSchema);


