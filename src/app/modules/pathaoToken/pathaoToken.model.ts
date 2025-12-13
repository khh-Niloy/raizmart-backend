import { model, Schema } from "mongoose";
import { IPathaoToken } from "./pathaoToken.interface";

const pathaoTokenSchema = new Schema<IPathaoToken>(
  {
    provider: { type: String, default: "pathao", unique: true, trim: true },
    accessToken: { type: String, required: true },
    refreshToken: { type: String, required: true },
    tokenType: { type: String },
    scope: [{ type: String }],
    expiresAt: { type: Date, required: true },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Ensure only one active token document per provider.
pathaoTokenSchema.index({ provider: 1 }, { unique: true });
// Support queries for near-expiry tokens.
pathaoTokenSchema.index({ expiresAt: 1 });

export const PathaoToken = model<IPathaoToken>("PathaoToken", pathaoTokenSchema);
