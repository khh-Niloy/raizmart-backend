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

// ============================================
// PERFORMANCE-OPTIMIZED INDEXES
// ============================================
// Critical indexes for slider queries - DO NOT REMOVE

// Active slider listings (most common query - homepage)
sliderSchema.index({ status: 1, createdAt: -1 });

export const Slider = model<ISlider>("Slider", sliderSchema);
