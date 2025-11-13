import { Request, Response } from "express";
import { couponServices } from "./coupon.service";
import { getConditionalData } from "../../utils/responseHelper";

const createCoupon = async (req: Request, res: Response) => {
  try {
    const coupon = await couponServices.createCouponService(req.body);
    res.status(201).json({ success: true, message: "Coupon created successfully", data: getConditionalData(coupon) });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message || "Failed to create coupon" });
  }
};

const getAllCoupons = async (_req: Request, res: Response) => {
  try {
    const coupons = await couponServices.getAllCouponsService();
    res.status(200).json({ success: true, message: "Coupons fetched successfully", data: getConditionalData(coupons) });
  } catch {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getCouponById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const coupon = await couponServices.getCouponByIdService(id);
    res.status(200).json({
      success: true,
      message: "Coupon fetched successfully",
      data: getConditionalData(coupon),
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("not found") ? 404 : 500;
    res.status(statusCode).json({
      success: false,
      message: errorMessage,
    });
  }
};

const updateCoupon = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Zod validation middleware has already validated and transformed the data
    // Build update payload - only include fields that are provided
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const payload: Partial<any> = {};

    if (req.body.code !== undefined) {
      payload.code = req.body.code;
    }

    if (req.body.discountType !== undefined) {
      payload.discountType = req.body.discountType;
    }

    if (req.body.discountValue !== undefined) {
      payload.discountValue = req.body.discountValue;
    }

    if (req.body.startDate !== undefined) {
      payload.startDate = req.body.startDate;
    }

    if (req.body.endDate !== undefined) {
      payload.endDate = req.body.endDate;
    }

    if (req.body.description !== undefined) {
      payload.description = req.body.description;
    }

    if (req.body.status !== undefined) {
      payload.status = req.body.status;
    }

    // Update the coupon
    const updatedCoupon = await couponServices.updateCouponService(id, payload);

    res.status(200).json({
      success: true,
      message: "Coupon updated successfully",
      data: getConditionalData(updatedCoupon),
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("not found") ? 404 : 400;
    res.status(statusCode).json({
      success: false,
      message: errorMessage,
    });
  }
};

const validateCoupon = async (req: Request, res: Response) => {
  try {
    const { code } = req.body;
    const couponData = await couponServices.validateCouponService(code);
    res.status(200).json({
      success: true,
      message: "Coupon is valid",
      data: getConditionalData(couponData),
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("not found") ? 404 : 400;
    res.status(statusCode).json({
      success: false,
      message: errorMessage,
    });
  }
};

const deleteCoupon = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const deletedCoupon = await couponServices.deleteCouponService(id);

    res.status(200).json({
      success: true,
      message: "Coupon deleted successfully",
      data: getConditionalData(deletedCoupon),
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("not found") ? 404 : 500;
    res.status(statusCode).json({
      success: false,
      message: errorMessage,
    });
  }
};

export const couponController = {
  createCoupon,
  getAllCoupons,
  getCouponById,
  updateCoupon,
  validateCoupon,
  deleteCoupon,
};




