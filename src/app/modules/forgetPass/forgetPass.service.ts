import { IForgetPass } from "./forgetPass.interface";
import { ForgetPass } from "./forgetPass.model";
import { generateUniqueSlug } from "../../utils/slug";
import { sendEmail } from "../../utils/sendEmail";

const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const createOTPService = async (body: { email?: string; phone?: string }) => {
  const { email } = body;

  if (!email) {
    throw new Error("Email is required");
  }

  // Generate 6-digit OTP
  const otp = generateOTP();

  // Set expiration time (e.g., 2 minutes from now)
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + 2);

  const forgetPassDoc: Partial<IForgetPass> = {
    email,
    otp,
    expiresAt,
  };

  await sendEmail({
    to: email,
    subject: "OTP for password reset",
    templateName: "otp",
    templateData: { otp },
  });

  const created = await ForgetPass.create(forgetPassDoc);
  return created;
};

const verifyOTPService = async (email: string, otp: string) => {
  const forgetPass = await ForgetPass.findOne({ email, otp });
  if (!forgetPass) {
    throw new Error("Invalid OTP");
  }
  if (forgetPass.expiresAt < new Date()) {
    await ForgetPass.deleteOne({ email, otp });
    throw new Error("OTP expired");
  }
  await ForgetPass.deleteOne({ email, otp });
  return null;
};

export const forgetPassServices = {
  createOTPService,
  verifyOTPService,
};

