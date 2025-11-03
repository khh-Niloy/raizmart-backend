import { model, Schema } from "mongoose";
import { IOffer } from "./offer.interface";

const offerSchema = new Schema<IOffer>(
  {
    imageUrl: { type: String, required: true },
    urlLink: { type: String },
    endAt: { type: Date },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const Offer = model<IOffer>("Offer", offerSchema);


