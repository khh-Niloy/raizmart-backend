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

export const ForgetPass = model<IForgetPass>("ForgetPass", forgetPassSchema);

