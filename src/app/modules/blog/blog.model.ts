import { model, Schema } from "mongoose";
import { IBlog } from "./blog.interface";

const blogSchema = new Schema<IBlog>(
  {
    blogTitle: { type: String, required: true, trim: true },
    category: { type: Schema.Types.ObjectId, ref: "BlogCategory", required: true },
    tags: [{ type: String, trim: true }],
    image: { type: String, required: true },
    blogContent: { type: Schema.Types.Mixed, required: true },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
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
// Critical indexes for blog queries - DO NOT REMOVE

// Slug lookup (already unique, but explicit for query optimization)
// Note: unique: true on slug field already creates an index
blogSchema.index({ slug: 1 }, { unique: true });

// Category-based blog listings
blogSchema.index({ category: 1, status: 1, createdAt: -1 });

// Active blog listings (most common query)
blogSchema.index({ status: 1, createdAt: -1 });

// Tag-based search (if implemented)
blogSchema.index({ tags: 1 });

export const Blog = model<IBlog>("Blog", blogSchema);
