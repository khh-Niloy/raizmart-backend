import { model, Schema } from "mongoose";
import { IOrder } from "./order.interface";

const orderItemAttributeSchema = new Schema(
  {
    attributeName: { type: String, required: true },
    attributeLabel: { type: String, required: true },
  },
  { _id: false, versionKey: false }
);

const orderItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true },
    productSlug: { type: String, required: true },
    sku: { type: String, required: true },
    images: [{ type: String }],
    attributes: [orderItemAttributeSchema],
    quantity: { type: Number, required: true, min: 1 },
    unitPriceOriginal: { type: Number, required: true, min: 0 },
    unitDiscountPct: { type: Number, min: 0, max: 100 },
    unitPriceFinal: { type: Number, required: true, min: 0 },
    lineSubtotal: { type: Number, required: true, min: 0 },
    lineDiscount: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false, versionKey: false }
);

const orderSchema = new Schema<IOrder>(
  {
    order_slug: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    status: {
      type: String,
    enum: ["pending", "approved", "hold", "cancel", "dispatch", "sent_with_pathao", "sent_with_steadfast", "delivered", "return_pending", "returned"],
      default: "pending",
    },
    currency: { type: String, default: "BDT" },
    customer: {
      fullName: { type: String, required: true },
      email: { type: String },
      phone: { type: String },
      division: { type: String },
      district: { type: String },
      thana: { type: String },
      address: { type: String },
      postalCode: { type: String },
    },
    delivery: {
      method: { type: String, enum: ["COURIER", "STORE_PICKUP"], required: true },
      division: { type: String },
      charge: { type: Number, default: 0 },
    },
    payment: {
      method: { type: String, enum: ["COD", "CARD", "BKASH", "NAGAD"], required: true },
    },
    couponCode: { type: String, default: null },
    invoiceUrl: { type: String, default: null },
    items: { type: [orderItemSchema], required: true },
    totals: {
      subtotal: { type: Number, required: true },
      discountTotal: { type: Number, required: true },
      itemDiscountTotal: { type: Number, required: true },
      couponDiscount: { type: Number, required: true },
      shippingTotal: { type: Number, required: true },
      grandTotal: { type: Number, required: true },
    },
    idempotencyKey: { type: String },
    clientReferenceId: { type: String },
    notes: { type: String },
    pathao: {
      consignmentId: { type: String },
      merchantOrderId: { type: String },
      orderStatus: { type: String },
      deliveryFee: { type: Number },
      payload: { type: Schema.Types.Mixed },
      response: { type: Schema.Types.Mixed },
      pushedAt: { type: Date },
    },
    steadfast: {
      consignmentId: { type: String },
      trackingCode: { type: String },
      invoice: { type: String },
      codAmount: { type: Number },
      payload: { type: Schema.Types.Mixed },
      response: { type: Schema.Types.Mixed },
      pushedAt: { type: Date },
    },
  },
  { timestamps: true, versionKey: false }
);

// ============================================
// PERFORMANCE-OPTIMIZED INDEXES
// ============================================
// Critical indexes for order queries - DO NOT REMOVE

// User order history (most common query)
orderSchema.index({ userId: 1, createdAt: -1 });

// Status filtering (admin order management) and date range queries
orderSchema.index({ status: 1, createdAt: -1 });

// Compound index for user orders by status
orderSchema.index({ userId: 1, status: 1, createdAt: -1 });

// Product order summary queries (find orders containing specific product)
orderSchema.index({ "items.productId": 1, status: 1, createdAt: -1 });

// Customer search (by email, phone in embedded customer object)
orderSchema.index({ "customer.email": 1 });
orderSchema.index({ "customer.phone": 1 });

// Idempotency key (for preventing duplicate orders)
orderSchema.index({ idempotencyKey: 1 }, { sparse: true });

export const Order = model<IOrder>("Order", orderSchema);


