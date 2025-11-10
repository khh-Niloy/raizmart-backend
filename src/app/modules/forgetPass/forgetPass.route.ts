import { Router } from "express";
import { zodValidation } from "../../middleware/zodValidate";
import { createOTPZodSchema, verifyOTPZodSchema } from "./forgetPass.validation";
import { forgetPassController } from "./forgetPass.controller";

export const forgetPassRoutes = Router();

forgetPassRoutes.post(
  "/create-otp",
  zodValidation(createOTPZodSchema),
  forgetPassController.createOTP
);

forgetPassRoutes.post(
  "/verify-otp",
  zodValidation(verifyOTPZodSchema),
  forgetPassController.verifyOTP
);

