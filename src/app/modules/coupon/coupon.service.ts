import { ICoupon } from "./coupon.interface";
import { Coupon } from "./coupon.model";

const createCouponService = async (body: ICoupon) => {
  const payload: ICoupon = { ...body } as ICoupon;
  
  // Set discountValue to 0 for FREE_DELIVERY if not provided
  if (payload.discountType === "FREE_DELIVERY") {
    payload.discountValue = payload.discountValue ?? 0;
  }
  
  if (payload.discountType === "PERCENT" && payload.discountValue > 100) {
    throw new Error("Percentage discount cannot exceed 100%");
  }
  
  if (payload.discountType === "FREE_DELIVERY" && payload.discountValue !== 0) {
    throw new Error("Free delivery coupons must have discountValue of 0");
  }
  
  const coupon = await Coupon.create(payload);
  return coupon;
};

const getAllCouponsService = async () => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  return coupons;
};

const getCouponByIdService = async (id: string) => {
  const coupon = await Coupon.findById(id);
  if (!coupon) {
    throw new Error("Coupon not found");
  }
  return coupon;
};

const updateCouponService = async (id: string, payload: Partial<ICoupon>) => {
  // Check if coupon exists
  const existingCoupon = await Coupon.findById(id);
  if (!existingCoupon) {
    throw new Error("Coupon not found");
  }

  // Build update data object - only include fields that are provided
  const updateData: Partial<ICoupon> = {};

  // Handle code - only update if provided
  if (payload.code !== undefined) {
    updateData.code = payload.code;
  }

  // Handle discountType - only update if provided
  if (payload.discountType !== undefined) {
    updateData.discountType = payload.discountType;
  }

  // Handle discountValue - validate percentage if discountType is PERCENT, or set to 0 for FREE_DELIVERY
  if (payload.discountValue !== undefined) {
    const discountType = payload.discountType || existingCoupon.discountType;
    if (discountType === "PERCENT" && payload.discountValue > 100) {
      throw new Error("Percentage discount cannot exceed 100%");
    }
    if (discountType === "FREE_DELIVERY" && payload.discountValue !== 0) {
      throw new Error("Free delivery coupons must have discountValue of 0");
    }
    updateData.discountValue = payload.discountValue;
  } else if (payload.discountType === "FREE_DELIVERY") {
    // If changing to FREE_DELIVERY without specifying discountValue, set it to 0
    updateData.discountValue = 0;
  }

  // Handle startDate - only update if provided
  if (payload.startDate !== undefined) {
    updateData.startDate = payload.startDate;
  }

  // Handle endDate - validate it's after startDate if both are provided
  if (payload.endDate !== undefined) {
    const startDate = payload.startDate || existingCoupon.startDate;
    if (payload.endDate < startDate) {
      throw new Error("End date must be after start date");
    }
    updateData.endDate = payload.endDate;
  }

  // Handle description - allow clearing with empty string
  if (payload.description !== undefined) {
    updateData.description = payload.description && payload.description.trim() !== "" ? payload.description : undefined;
  }

  // Handle status - only update if provided
  if (payload.status !== undefined) {
    updateData.status = payload.status;
  }

  // Update the coupon
  const updatedCoupon = await Coupon.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  });

  if (!updatedCoupon) {
    throw new Error("Failed to update coupon");
  }

  return updatedCoupon;
};

const validateCouponService = async (code: string) => {
  // Find coupon by code (case-insensitive)
  const coupon = await Coupon.findOne({ code: code.toUpperCase() });
  
  if (!coupon) {
    throw new Error("Coupon not found");
  }

  // Check if coupon is active
  if (coupon.status !== "active") {
    throw new Error("Coupon is not active");
  }

  // Check if coupon is within valid date range
  const now = new Date();
  if (now < coupon.startDate) {
    throw new Error("Coupon is not yet valid");
  }

  if (now > coupon.endDate) {
    throw new Error("Coupon has expired");
  }

  // Return coupon value information
  // For FREE_DELIVERY, only return discountType
  if (coupon.discountType === "FREE_DELIVERY") {
    return {
      discountType: coupon.discountType,
    };
  }

  // For PERCENT and FIXED, return both discountType and discountValue
  return {
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
  };
};

const deleteCouponService = async (id: string) => {
  const deletedCoupon = await Coupon.findByIdAndDelete(id);

  if (!deletedCoupon) {
    throw new Error("Coupon not found");
  }

  return deletedCoupon;
};

export const couponServices = {
  createCouponService,
  getAllCouponsService,
  getCouponByIdService,
  updateCouponService,
  validateCouponService,
  deleteCouponService,
};


