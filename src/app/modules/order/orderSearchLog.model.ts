import { Schema, model, Types } from "mongoose";

export interface IOrderSearchLog {
  actorId?: Types.ObjectId;
  actorRole?: string;
  ip?: string;
  userAgent?: string;
  searchTerm: string;
  page?: number;
  limit?: number;
  sort?: string;
  resultsCount?: number;
  durationMs?: number;
  createdAt: Date;
}

const orderSearchLogSchema = new Schema<IOrderSearchLog>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: "User" },
    actorRole: { type: String },
    ip: { type: String },
    userAgent: { type: String },
    searchTerm: { type: String, required: true, index: true },
    page: { type: Number },
    limit: { type: Number },
    sort: { type: String },
    resultsCount: { type: Number },
    durationMs: { type: Number },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

// ============================================
// PERFORMANCE-OPTIMIZED INDEXES
// ============================================
// Critical indexes for order search log queries - DO NOT REMOVE

// Time-based queries (most common - log analysis)
orderSearchLogSchema.index({ createdAt: -1 });

// Actor-based queries (user-specific search history)
orderSearchLogSchema.index({ actorId: 1, createdAt: -1 });

// Search term analysis (for analytics)
// Note: searchTerm already has index: true in schema definition, but we keep this for clarity
orderSearchLogSchema.index({ searchTerm: 1 });

export const OrderSearchLog = model<IOrderSearchLog>("OrderSearchLog", orderSearchLogSchema);


