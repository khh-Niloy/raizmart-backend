import { model, Schema } from "mongoose";
import { IBrand } from "./brand.interface";

const brandSchema = new Schema<IBrand>(
  {
    name: { type: String, required: true, trim: true, unique: true },
    image: { type: String, required: false },
    slug: { type: String, required: true, unique: true, lowercase: true },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============================================
// PERFORMANCE-OPTIMIZED INDEXES
// ============================================
// Critical indexes for brand queries - DO NOT REMOVE

// General brand listings
brandSchema.index({ createdAt: -1 });

export const Brand = model<IBrand>("Brand", brandSchema);
