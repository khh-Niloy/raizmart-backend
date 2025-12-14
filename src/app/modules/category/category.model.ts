import { model, Schema } from "mongoose";
import { ICategory } from "./category.interface";

const categorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    image: { type: String, required: false },
    subcategories: [{ type: Schema.Types.ObjectId, ref: "Subcategory" }],
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============================================
// PERFORMANCE-OPTIMIZED INDEXES
// ============================================
// Critical indexes for category queries - DO NOT REMOVE

// Slug lookup (already unique, but explicit for query optimization)
// Note: unique: true on slug field already creates an index
categorySchema.index({ slug: 1 }, { unique: true });

// General category listings
categorySchema.index({ createdAt: -1 });

export const Category = model<ICategory>("Category", categorySchema);


