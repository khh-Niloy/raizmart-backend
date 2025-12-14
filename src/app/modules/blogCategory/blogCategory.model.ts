import { model, Schema } from "mongoose";
import { IBlogCategory } from "./blogCategory.interface";

const blogCategorySchema = new Schema<IBlogCategory>(
  {
    name: { type: String, required: true, trim: true, unique: true },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============================================
// PERFORMANCE-OPTIMIZED INDEXES
// ============================================
// Critical indexes for blog category queries - DO NOT REMOVE

// Name lookup (already unique, but explicit for query optimization)
// Note: unique: true on name field already creates an index
blogCategorySchema.index({ name: 1 }, { unique: true });

// General blog category listings
blogCategorySchema.index({ createdAt: -1 });

export const BlogCategory = model<IBlogCategory>("BlogCategory", blogCategorySchema);
