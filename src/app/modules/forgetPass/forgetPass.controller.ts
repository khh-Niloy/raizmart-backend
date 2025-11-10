import { NextFunction, Request, Response } from "express";
import { forgetPassServices } from "./forgetPass.service";
import { getConditionalData } from "../../utils/responseHelper";

const createOTP = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const forgetPass = await forgetPassServices.createOTPService(req.body);
    res.status(201).json({
      success: true,
      message: "OTP created successfully",
      data: getConditionalData(forgetPass),
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    next(error);
  }
};

const verifyOTP = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, otp } = req.body;
    const verifyOTP = await forgetPassServices.verifyOTPService(email, otp);
    res.status(200).json({
      success: true,
      message: "OTP verified successfully",
      data: getConditionalData(verifyOTP),
    });
  } catch (error) {
    next(error);
  }
};

export const forgetPassController = {
  createOTP,
  verifyOTP,
};

