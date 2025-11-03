export type DiscountType = "PERCENT" | "FIXED";

export interface ICoupon {
  code: string;
  discountType: DiscountType;
  discountValue: number; // If percentage, interpreted as 0-100; if fixed, as currency amount
  startDate: Date;
  endDate: Date;
  description?: string;
  status: "active" | "inactive";
}


