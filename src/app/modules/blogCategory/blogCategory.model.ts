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

// General blog category listings
blogCategorySchema.index({ createdAt: -1 });

export const BlogCategory = model<IBlogCategory>("BlogCategory", blogCategorySchema);
