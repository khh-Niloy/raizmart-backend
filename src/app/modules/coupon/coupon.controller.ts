import { Request, Response } from "express";
import { couponServices } from "./coupon.service";

const createCoupon = async (req: Request, res: Response) => {
  try {
    const coupon = await couponServices.createCouponService(req.body);
    res.status(201).json({ success: true, message: "Coupon created successfully", data: coupon });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message || "Failed to create coupon" });
  }
};

const getAllCoupons = async (_req: Request, res: Response) => {
  try {
    const coupons = await couponServices.getAllCouponsService();
    res.status(200).json({ success: true, message: "Coupons fetched successfully", data: coupons });
  } catch (_error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const couponController = {
  createCoupon,
  getAllCoupons,
};




