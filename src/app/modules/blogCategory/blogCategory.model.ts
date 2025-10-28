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

export const BlogCategory = model<IBlogCategory>("BlogCategory", blogCategorySchema);
