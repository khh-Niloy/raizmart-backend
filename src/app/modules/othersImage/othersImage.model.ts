import { model, Schema } from "mongoose";
import { IOthersImage } from "./othersImage.interface";

const othersImageSchema = new Schema<IOthersImage>(
  {
    imageUrl: { type: String, required: true },
    redirectUrl: { type: String },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const OthersImage = model<IOthersImage>("OthersImage", othersImageSchema);
