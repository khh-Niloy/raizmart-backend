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

export const Blog = model<IBlog>("Blog", blogSchema);
