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
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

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
