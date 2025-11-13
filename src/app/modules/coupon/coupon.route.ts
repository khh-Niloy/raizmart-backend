import { Router } from "express";
import { couponController } from "./coupon.controller";
import { zodValidation } from "../../middleware/zodValidate";
import { createCouponZodSchema, updateCouponZodSchema, validateCouponZodSchema } from "./coupon.validation";

export const couponRoutes = Router();

// POST /api/v1/coupons - Create coupon
// eslint-disable-next-line @typescript-eslint/no-explicit-any
couponRoutes.post("/", zodValidation(createCouponZodSchema as any), couponController.createCoupon);

// POST /api/v1/coupons/validate - Validate coupon and return value
// eslint-disable-next-line @typescript-eslint/no-explicit-any
couponRoutes.post("/validate", zodValidation(validateCouponZodSchema as any), couponController.validateCoupon);

// GET /api/v1/coupons - Get all coupons
couponRoutes.get("/", couponController.getAllCoupons);

// GET /api/v1/coupons/:id - Get single coupon by ID
couponRoutes.get("/:id", couponController.getCouponById);

// PATCH /api/v1/coupons/:id - Update coupon (all fields optional)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
couponRoutes.patch("/:id", zodValidation(updateCouponZodSchema as any), couponController.updateCoupon);

// DELETE /api/v1/coupons/:id - Delete coupon
couponRoutes.delete("/:id", couponController.deleteCoupon);

export default couponRoutes;




