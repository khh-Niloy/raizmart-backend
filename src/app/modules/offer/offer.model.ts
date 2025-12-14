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

// ============================================
// PERFORMANCE-OPTIMIZED INDEXES
// ============================================
// Critical indexes for offer queries - DO NOT REMOVE

// Active offer listings (most common query)
offerSchema.index({ status: 1, createdAt: -1 });

// Active offers with valid end date (for filtering expired offers)
offerSchema.index({ status: 1, endAt: 1, createdAt: -1 });

export const Offer = model<IOffer>("Offer", offerSchema);


