export interface IForgetPass {
  _id?: string;
  email?: string;
  phone?: string;
  otp: string; // 6 digit OTP code
  expiresAt: Date; // OTP expiration time
  createdAt?: Date;
  updatedAt?: Date;
}

