export type DiscountType = "PERCENT" | "FIXED" | "FREE_DELIVERY";

export interface ICoupon {
  code: string;
  discountType: DiscountType;
  discountValue: number; // If percentage, interpreted as 0-100; if fixed, as currency amount; if FREE_DELIVERY, can be 0 or ignored
  startDate: Date;
  endDate: Date;
  description?: string;
  status: "active" | "inactive";
}


