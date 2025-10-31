import { ICoupon } from "./coupon.interface";
import { Coupon } from "./coupon.model";

const createCouponService = async (body: ICoupon) => {
  const payload: ICoupon = { ...body } as ICoupon;
  if (payload.discountType === "PERCENT" && payload.discountValue > 100) {
    throw new Error("Percentage discount cannot exceed 100%");
  }
  const coupon = await Coupon.create(payload);
  return coupon;
};

const getAllCouponsService = async () => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  return coupons;
};

export const couponServices = {
  createCouponService,
  getAllCouponsService,
};


