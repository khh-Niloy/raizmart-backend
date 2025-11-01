import { Router } from "express";
import { couponController } from "./coupon.controller";
import { zodValidation } from "../../middleware/zodValidate";
import { createCouponZodSchema } from "./coupon.validation";

export const couponRoutes = Router();

// POST /api/v1/coupons - Create coupon
couponRoutes.post("/", zodValidation(createCouponZodSchema as any), couponController.createCoupon);

// GET /api/v1/coupons - Get all coupons
couponRoutes.get("/", couponController.getAllCoupons);

export default couponRoutes;




