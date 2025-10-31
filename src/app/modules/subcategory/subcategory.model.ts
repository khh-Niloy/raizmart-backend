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
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Ensure uniqueness of slug within the scope of a category (allow many subcategories per category)
// subcategorySchema.index({ category: 1}, { unique: true });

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
