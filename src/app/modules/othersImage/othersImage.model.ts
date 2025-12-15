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

// ============================================
// PERFORMANCE-OPTIMIZED INDEXES
// ============================================
// Critical indexes for other images queries - DO NOT REMOVE

// Active image listings (most common query - homepage)
othersImageSchema.index({ status: 1, createdAt: -1 });

export const OthersImage = model<IOthersImage>("OthersImage", othersImageSchema);
