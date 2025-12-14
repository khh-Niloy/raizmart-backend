import { model, Schema } from "mongoose";
import { IauthProvider, IUser, Role } from "./user.interface";

const authProviderSchema = new Schema<IauthProvider>(
  {
    provider: {
      type: String,
      required: true,
    },
    providerId: {
      type: String,
      required: true,
    },
  },
  {
    versionKey: false,
    _id: false,
  }
);

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, unique: true, lowercase: true },
    password: { type: String },
    role: { type: String, enum: Object.values(Role), default: Role.USER },
    phone: { type: String, unique: true },
    picture: { type: String },
    address: { type: String },
    isDeleted: { type: Boolean, default: false },
    isVerified: { type: Boolean, default: false },
    auths: [authProviderSchema],
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============================================
// PERFORMANCE-OPTIMIZED INDEXES
// ============================================
// Critical indexes for user queries - DO NOT REMOVE

// Email lookup (already unique, but explicit for query optimization)
// Note: unique: true on email field already creates an index
userSchema.index({ email: 1 }, { unique: true, sparse: true });

// Phone lookup (already unique, but explicit for query optimization)
// Note: unique: true on phone field already creates an index
userSchema.index({ phone: 1 }, { unique: true, sparse: true });

// Role-based queries (admin user management)
userSchema.index({ role: 1, isDeleted: 1, createdAt: -1 });

// Active user queries (excluding deleted users)
userSchema.index({ isDeleted: 1, createdAt: -1 });

// Authentication provider lookup
userSchema.index({ "auths.provider": 1, "auths.providerId": 1 });

export const User = model<IUser>("User", userSchema);
