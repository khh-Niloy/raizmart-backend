import { model, Schema } from "mongoose";
import { IFeaturedItem } from "./featuredItem.interface";

const featuredItemSchema = new Schema<IFeaturedItem>(
  {
    name: { type: String, required: true, trim: true },
    path: { type: String, required: true, trim: true },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const FeaturedItem = model<IFeaturedItem>(
  "FeaturedItem",
  featuredItemSchema
);
