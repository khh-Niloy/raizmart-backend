import { model, Schema } from "mongoose";
import { IForgetPass } from "./forgetPass.interface";

const forgetPassSchema = new Schema<IForgetPass>(
  {
    email: { type: String, lowercase: true, trim: true },
    otp: { type: String, required: true, minlength: 6, maxlength: 6 },
    expiresAt: { type: Date, required: true },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============================================
// PERFORMANCE-OPTIMIZED INDEXES
// ============================================
// Critical indexes for forget password queries - DO NOT REMOVE

// Email + OTP lookup (most common query - OTP validation)
forgetPassSchema.index({ email: 1, otp: 1 });

// Expired OTP cleanup (for scheduled cleanup jobs)
forgetPassSchema.index({ expiresAt: 1 });

export const ForgetPass = model<IForgetPass>("ForgetPass", forgetPassSchema);

