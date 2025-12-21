import { model, Schema } from "mongoose";
import { ISubSubCategory } from "./subSubCategory.interface";
import { Subcategory } from "../subcategory/subcategory.model";

const subSubCategorySchema = new Schema<ISubSubCategory>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    subcategory: { type: Schema.Types.ObjectId, ref: "Subcategory", required: true },
    isActive: { type: Boolean, default: true },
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
// Critical indexes for sub-subcategory queries - DO NOT REMOVE

// Subcategory-based lookup (most common query)
subSubCategorySchema.index({ subcategory: 1, createdAt: -1 });

// Slug lookup (for product service queries)
subSubCategorySchema.index({ slug: 1, subcategory: 1 });

// Active sub-subcategories
subSubCategorySchema.index({ isActive: 1, createdAt: -1 });

// General sub-subcategory listings
subSubCategorySchema.index({ createdAt: -1 });

// Keep parent Subcategory.subSubcategories in sync when a SubSubCategory is created
subSubCategorySchema.post("save", async function (doc) {
  await Subcategory.updateOne(
    { _id: doc.subcategory },
    { $addToSet: { subSubcategories: doc._id } }
  );
});

export const SubSubCategory = model<ISubSubCategory>(
  "SubSubCategory",
  subSubCategorySchema
);
