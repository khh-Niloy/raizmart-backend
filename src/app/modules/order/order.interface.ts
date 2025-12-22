import { Types } from "mongoose";

export type PaymentMethod = "COD" | "CARD" | "BKASH" | "NAGAD";
export type DeliveryMethod = "COURIER" | "STORE_PICKUP";
export type OrderStatus =
  | "pending"
  | "approved"
  | "hold"
  | "cancel"
  | "dispatch"
  | "sent_with_pathao"
  | "sent_with_steadfast"
  | "delivered"
  | "return_pending"
  | "returned";

export interface OrderCustomer {
  fullName: string;
  email?: string;
  phone?: string;
  division?: string;
  district?: string;
  thana?: string;
  address?: string;
  postalCode?: string;
}

export interface OrderDelivery {
  method: DeliveryMethod;
  division?: string;
  charge?: number; // client-provided but server overrides
}

export interface OrderPayment {
  method: PaymentMethod;
}

export interface OrderItemSnapshotAttribute {
  attributeName: string;
  attributeLabel: string;
}

export interface OrderItem {
  productId: Types.ObjectId;
  productName: string;
  productSlug: string;
  sku: string;
  images: string[];
  attributes: OrderItemSnapshotAttribute[];
  quantity: number;
  unitPriceOriginal: number; // before discount
  unitDiscountPct?: number;
  unitPriceFinal: number; // after discount
  lineSubtotal: number; // unitPriceOriginal * qty
  lineDiscount: number; // (unitPriceOriginal - unitPriceFinal) * qty
  lineTotal: number; // unitPriceFinal * qty
}

export interface IOrder {
  _id?: string;
  order_slug: string;
  userId?: Types.ObjectId; // optional for guest checkout
  status: OrderStatus;
  currency: string;
  customer: OrderCustomer;
  delivery: OrderDelivery;
  payment: OrderPayment;
  couponCode?: string | null;
  invoiceUrl?: string | null;
  items: OrderItem[];
  totals: {
    subtotal: number;
    discountTotal: number;
    itemDiscountTotal: number;
    couponDiscount: number;
    shippingTotal: number;
    grandTotal: number;
  };
  idempotencyKey?: string;
  clientReferenceId?: string;
  notes?: string;
  pathao?: {
    consignmentId?: string;
    merchantOrderId?: string;
    orderStatus?: string;
    deliveryFee?: number;
    payload?: unknown;
    response?: unknown;
    pushedAt?: Date;
  };
  steadfast?: {
    consignmentId?: string;
    trackingCode?: string;
    invoice?: string;
    codAmount?: number;
    payload?: unknown;
    response?: unknown;
    pushedAt?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}


