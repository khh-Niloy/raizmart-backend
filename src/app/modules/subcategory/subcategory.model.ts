import { model, Schema } from "mongoose";
import { ISubcategory } from "./subcategory.interface";
import { Category } from "../category/category.model";

const subcategorySchema = new Schema<ISubcategory>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    subSubcategories: [{ type: Schema.Types.ObjectId, ref: "SubSubCategory" }],
    image: { type: String, required: false },
    isFeatured: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============================================
// PERFORMANCE-OPTIMIZED INDEXES
// ============================================
// Critical indexes for subcategory queries - DO NOT REMOVE

// Category-based subcategory lookup (most common query)
subcategorySchema.index({ category: 1, createdAt: -1 });

// Slug lookup (for product service queries)
subcategorySchema.index({ slug: 1, category: 1 });

// General subcategory listings
subcategorySchema.index({ createdAt: -1 });

// Keep parent Category.subcategories in sync when a Subcategory is created
subcategorySchema.post("save", async function (doc) {
  await Category.updateOne(
    { _id: doc.category },
    { $addToSet: { subcategories: doc._id } }
  );
});

export const Subcategory = model<ISubcategory>(
  "Subcategory",
  subcategorySchema
);
