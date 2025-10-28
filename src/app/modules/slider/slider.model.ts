import { model, Schema } from "mongoose";
import { ISlider } from "./slider.interface";

const sliderSchema = new Schema<ISlider>(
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

export const Slider = model<ISlider>("Slider", sliderSchema);
