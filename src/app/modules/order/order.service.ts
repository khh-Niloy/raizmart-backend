/* eslint-disable @typescript-eslint/no-explicit-any */
import { Types } from "mongoose";
import { Product } from "../product/product.model";
import { Order } from "./order.model";
import { IOrder, OrderItem } from "./order.interface";
import { Coupon } from "../coupon/coupon.model";
import { User } from "../user/user.model";
import { parsePagination, buildMeta } from "../../utils/pagination";
import { generateOrdersPDF } from "../../utils/pdfGenerator";
import { sendEmail } from "../../utils/sendEmail";
import { uploadBufferToCloudinary } from "../../config/cloudinary.config";
import { OrderSearchLog } from "./orderSearchLog.model";

interface CreateOrderInput {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  customer: any;
  payment: { method: string };
  delivery: { method: string; division?: string; charge?: number };
  cart: { sku: string; quantity: number }[];
  coupon?: { code?: string | null };
  idempotencyKey?: string;
  clientReferenceId?: string;
  notes?: string;
}

const toNumber = (v: unknown): number | null => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const round2 = (n: number) => Number(n.toFixed(2));
// Minimal human-readable formatters
const fmtBDT = (v: unknown): string => {
  const n = Number(v);
  return Number.isFinite(n) ? `৳ ${Math.round(n)}` : "৳ 0";
};
const fmtPct = (p?: number): string =>
  typeof p === "number" ? `${round2(p)}%` : "0%";

const generateOrderSlug = (): string => {
  // const ts = Date.now().toString(36).toUpperCase();
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  // return `ORD-${ts}-${rnd}`;
  return `ORD-${rnd}`;
};

export const createOrderService = async (
  body: CreateOrderInput,
  userId?: string
) => {
  // Resolve SKUs to product variants
  const skuSet = new Set(body.cart.map((i) => i.sku));
  const skus = Array.from(skuSet);

  // Find all products that contain any of these variant SKUs
  const products = await Product.find({ "variants.sku": { $in: skus } })
    .select(
      "name slug images attributes variants price stock discountPercentage discountedPrice isFreeDelivery"
    )
    .lean();

  // Map sku -> { product, variant }
  const skuToRecord = new Map<string, any>();
  for (const p of products) {
    for (const v of p.variants || []) {
      if (skus.includes(v.sku)) {
        skuToRecord.set(v.sku, { product: p, variant: v });
      }
    }
  }

  // Build order items
  const items: OrderItem[] = [];
  let hasFreeDeliveryProduct = false;

  for (const cartItem of body.cart) {
    const rec = skuToRecord.get(cartItem.sku);
    if (!rec) {
      throw new Error(`Invalid SKU: ${cartItem.sku}`);
    }
    const { product, variant } = rec;

    // Check if this product has free delivery
    if (product.isFreeDelivery === true) {
      hasFreeDeliveryProduct = true;
    }

    // Stock validation
    const variantStock = toNumber(variant?.stock);
    if (variantStock === null || variantStock < cartItem.quantity) {
      throw new Error(`Out of stock for SKU: ${cartItem.sku}`);
    }

    // Price resolution for variant
    const vFinal = toNumber(variant?.finalPrice);
    const vDiscPct = toNumber(variant?.discountPercentage) ?? undefined;
    const vDiscPrice = toNumber(variant?.discountedPrice);

    const unitOriginal = vFinal ?? null;
    let unitFinal: number | null = null;
    if (vDiscPrice !== null) {
      unitFinal = vDiscPrice;
    } else if (unitOriginal !== null && vDiscPct !== undefined) {
      unitFinal = round2(unitOriginal * (1 - vDiscPct / 100));
    } else if (unitOriginal !== null) {
      unitFinal = unitOriginal;
    }

    if (unitOriginal === null || unitFinal === null) {
      throw new Error(`Unpriceable SKU: ${cartItem.sku}`);
    }

    // Images: prefer color attribute images matching variant attributeCombination
    let images: string[] = [];
    if (variant.attributeCombination && product.attributes) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const colorAttr = variant.attributeCombination.find(
        (a: any) => a.attributeType === "color"
      );
      if (colorAttr) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const attr = (product.attributes || []).find(
          (a: any) => a.type === "color"
        );
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const val = attr?.values?.find(
          (v: any) => v.value === colorAttr.attributeValue
        );
        if (val?.images && Array.isArray(val.images) && val.images.length > 0) {
          images = val.images;
        }
      }
    }
    if ((!images || images.length === 0) && Array.isArray(product.images)) {
      images = product.images;
    }

    const qty = cartItem.quantity;
    const lineSubtotal = round2(unitOriginal * qty);
    const lineTotal = round2(unitFinal * qty);
    const lineDiscount = round2(lineSubtotal - lineTotal);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const attributes = (variant.attributeCombination || []).map((a: any) => ({
      attributeName: a.attributeName,
      attributeLabel: a.attributeLabel,
    }));

    items.push({
      productId: product._id as unknown as Types.ObjectId,
      productName: product.name,
      productSlug: product.slug,
      sku: variant.sku,
      images,
      attributes,
      quantity: qty,
      unitPriceOriginal: unitOriginal,
      unitDiscountPct: vDiscPct || undefined,
      unitPriceFinal: unitFinal,
      lineSubtotal,
      lineDiscount,
      lineTotal,
    });
  }

  // Totals
  const itemSubtotal = round2(items.reduce((s, it) => s + it.lineSubtotal, 0));
  const itemDiscountTotal = round2(
    items.reduce((s, it) => s + it.lineDiscount, 0)
  );
  const subtotalAfterItemDiscount = round2(itemSubtotal - itemDiscountTotal);

  // Coupon application (by code text from client)
  let couponDiscount = 0;
  let isFreeDeliveryCoupon = false;
  const rawCode = body.coupon?.code ?? null;
  if (rawCode && typeof rawCode === "string" && rawCode.trim() !== "") {
    const code = rawCode.trim().toUpperCase();
    const now = new Date();
    const coupon = await Coupon.findOne({
      code,
      status: "active",
      startDate: { $lte: now },
      endDate: { $gte: now },
    }).lean();
    if (coupon) {
      if (coupon.discountType === "PERCENT") {
        couponDiscount = round2(
          subtotalAfterItemDiscount * (coupon.discountValue / 100)
        );
      } else if (coupon.discountType === "FIXED") {
        couponDiscount = round2(
          Math.min(coupon.discountValue, subtotalAfterItemDiscount)
        );
      } else if (coupon.discountType === "FREE_DELIVERY") {
        // Free delivery coupon: no discount on items, but shipping will be free
        isFreeDeliveryCoupon = true;
        couponDiscount = 0;
      }
    }
  }
  const discountTotal = round2(itemDiscountTotal + couponDiscount);

  // Shipping: compute by division when COURIER (Dhaka=60, otherwise=120). Ignore client charge
  // If free delivery coupon is applied OR any product has isFreeDelivery=true, shipping is free
  const resolveDivision = (d?: string) => (d || "").trim().toLowerCase();
  const normalizedDivision = resolveDivision(body.delivery?.division);
  let shippingTotal = 0;
  if (!isFreeDeliveryCoupon && !hasFreeDeliveryProduct && body.delivery.method === "COURIER") {
    shippingTotal = normalizedDivision === "dhaka" ? 60 : 120;
  }

  const grandTotal = round2(itemSubtotal - discountTotal + shippingTotal);

  const orderDoc: Partial<IOrder> = {
    order_slug: generateOrderSlug(),
    userId: userId ? new Types.ObjectId(userId) : undefined,
    status: "REQUESTED",
    currency: "BDT",
    customer: body.customer,
    delivery: {
      method: body.delivery.method,
      division: normalizedDivision,
      charge: shippingTotal,
    },
    payment: { method: body.payment.method as any },
    couponCode: body.coupon?.code ?? null,
    items,
    totals: {
      subtotal: itemSubtotal,
      discountTotal,
      itemDiscountTotal,
      couponDiscount,
      shippingTotal,
      grandTotal,
    },
    invoiceUrl: null,
    idempotencyKey: body.idempotencyKey,
    clientReferenceId: body.clientReferenceId,
    notes: body.notes,
  } as any;

  const created = await Order.create(orderDoc);

  try {
    for (const item of items) {
      const productId = new Types.ObjectId(String(item.productId));
      const updateResult = await Product.updateOne(
        {
          _id: productId,
          variants: {
            $elemMatch: { sku: item.sku, stock: { $gte: item.quantity } },
          },
        },
        {
          $inc: {
            "variants.$.stock": -item.quantity,
          },
        }
      );

      if (updateResult.modifiedCount === 0) {
        throw new Error(`Failed to decrement stock for SKU: ${item.sku}`);
      }
    }
  } catch (error) {
    await Order.findByIdAndDelete(created._id);
    throw error;
  }

  // generate invoice and send email to customer
  try {
    const createdOrder = (await Order.findById(
      created._id
    ).lean()) as IOrder | null;
    if (createdOrder) {
      const invoiceBuffer = await generateOrdersPDF([createdOrder]);
      let invoiceUrl: string | undefined;

      try {
        const uploadResult = await uploadBufferToCloudinary(
          invoiceBuffer,
          createdOrder.order_slug
        );
        if (!uploadResult) {
          throw new Error("Error uploading pdf");
        }

        invoiceUrl = uploadResult?.secure_url;
        console.log(invoiceUrl);

        if (invoiceUrl) {
          await Order.findByIdAndUpdate(created._id, { invoiceUrl });
          createdOrder.invoiceUrl = invoiceUrl;
        }
      } catch (uploadError) {
        console.error("Failed to upload invoice to Cloudinary:", uploadError);
      }

      const formatCurrency = (amount?: number) => {
        if (typeof amount !== "number" || Number.isNaN(amount)) return "৳ 0";
        return `৳ ${Math.round(amount).toLocaleString("en-IN")}`;
      };

      let recipientEmail = createdOrder.customer?.email?.trim() || "";
      let recipientName = createdOrder.customer?.fullName?.trim() || "";

      let userEmail: string | undefined;
      let userName: string | undefined;
      if ((!recipientEmail || !recipientName) && createdOrder.userId) {
        const userDoc = await User.findById(createdOrder.userId)
          .select("email name")
          .lean();
        userEmail = userDoc?.email?.trim();
        userName = userDoc?.name?.trim();
      }

      if (!recipientEmail && userEmail) {
        recipientEmail = userEmail;
      }
      if (!recipientName && userName) {
        recipientName = userName;
      }

      if (recipientEmail) {
        const totals = createdOrder.totals || ({} as IOrder["totals"]);

        const templateData = {
          customerName: recipientName || "Customer",
          orderSlug: createdOrder.order_slug,
          orderDate: createdOrder.createdAt
            ? new Date(createdOrder.createdAt).toLocaleString("en-US", {
                timeZone: "Asia/Dhaka",
              })
            : new Date().toLocaleString("en-US", { timeZone: "Asia/Dhaka" }),
          paymentMethod: createdOrder.payment?.method || "N/A",
          deliveryMethod: createdOrder.delivery?.method || "N/A",
          deliveryDivision: createdOrder.delivery?.division || "N/A",
          deliveryCharge: formatCurrency(createdOrder.delivery?.charge),
          invoiceUrl: createdOrder.invoiceUrl,
          totals: {
            subtotal: formatCurrency(totals.subtotal),
            itemDiscountTotal: formatCurrency(totals.itemDiscountTotal),
            couponDiscount: formatCurrency(totals.couponDiscount),
            shippingTotal: formatCurrency(totals.shippingTotal),
            grandTotal: formatCurrency(totals.grandTotal),
          },
          items: (createdOrder.items || []).map((item) => ({
            name: item.productName,
            quantity: item.quantity,
            unitPriceFinal: formatCurrency(item.unitPriceFinal),
            lineTotal: formatCurrency(item.lineTotal),
          })),
        };

        await sendEmail({
          to: recipientEmail,
          subject: `Invoice for order ${createdOrder.order_slug}`,
          templateName: "order-invoice",
          templateData,
          attachments: [
            {
              filename: `${createdOrder.order_slug}.pdf`,
              content: invoiceBuffer,
              contentType: "application/pdf",
            },
          ],
        });
      }
    }
  } catch (error) {
    console.error("Failed to generate or send invoice email:", error);
  }

  return created;
};

export const orderService = {
  createOrderService,
  async getUserOrders(
    userId: string,
    query: { page?: number | string; limit?: number | string; sort?: string }
  ) {
    const { page, limit, skip, sort } = parsePagination(query);
    const [items, total] = await Promise.all([
      Order.find({ userId }).sort(sort).skip(skip).limit(limit).lean(),
      Order.countDocuments({ userId }),
    ]);
    const meta = buildMeta(total, page, limit);
    return { items, meta };
  },
  async searchOrdersByUser(params: {
    searchTerm: string;
    page?: number | string;
    limit?: number | string;
    sort?: string;
  }) {
    const { searchTerm } = params;
    const { page, limit, skip, sort } = parsePagination(params);

    const regex = new RegExp(searchTerm, "i");

    // Find matching users first
    const matchingUsers = await User.find({
      $or: [
        { name: { $regex: regex } },
        { email: { $regex: regex } },
        { phone: { $regex: regex } },
      ],
    })
      .select("_id")
      .lean();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const userIds = matchingUsers.map((u: any) => u._id);

    // Orders filter: by userId or by embedded customer fields
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: any = {
      $or: [
        { userId: { $in: userIds } },
        { "customer.fullName": { $regex: regex } },
        { "customer.email": { $regex: regex } },
        { "customer.phone": { $regex: regex } },
      ],
    };

    const [items, total] = await Promise.all([
      Order.find(filter)
        .populate({ path: "userId", select: "name email phone", model: "User" })
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments(filter),
    ]);

    const meta = buildMeta(total, page, limit);
    return { items, meta };
  },
  async logOrderSearch(log: {
    actorId?: string;
    actorRole?: string;
    ip?: string;
    userAgent?: string;
    searchTerm: string;
    page?: number;
    limit?: number;
    sort?: string;
    resultsCount?: number;
    durationMs?: number;
  }) {
    try {
      await OrderSearchLog.create({
        actorId: log.actorId ? new Types.ObjectId(log.actorId) : undefined,
        actorRole: log.actorRole,
        ip: log.ip,
        userAgent: log.userAgent,
        searchTerm: log.searchTerm,
        page: log.page,
        limit: log.limit,
        sort: log.sort,
        resultsCount: log.resultsCount,
        durationMs: log.durationMs,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any);
    } catch {
      // Swallow logging errors to not affect main flow
    }
  },
  async getAllOrdersNoPagination(query: {
    sort?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const { sort } = parsePagination({ sort: query.sort });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: any = {};
    if (query.status) filter.status = query.status;
    if (query.startDate || query.endDate) {
      filter.createdAt = {};
      if (query.startDate) {
        const startDate = new Date(query.startDate);
        startDate.setHours(0, 0, 0, 0);
        filter.createdAt.$gte = startDate;
      }
      if (query.endDate) {
        const endDate = new Date(query.endDate);
        endDate.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = endDate;
      }
    }

    const orders = await Order.find(filter)
      .populate({
        path: "userId",
        select: "name email phone picture address role createdAt",
        model: "User",
      })
      .sort(sort)
      .lean();

    const productIds = new Set<string>();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    orders.forEach((order: any) => {
      if (order.items && Array.isArray(order.items)) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        order.items.forEach((item: any) => {
          if (item.productId) productIds.add(String(item.productId));
        });
      }
    });

    const products = await Product.find({
      _id: { $in: Array.from(productIds) },
    })
      .select("name slug images")
      .lean();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const productMap = new Map(products.map((p: any) => [String(p._id), p]));

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const enrichedOrders = orders.map((order: any) => {
      if (order.items && Array.isArray(order.items)) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        order.items = order.items.map((item: any) => {
          const qty = Number(item.quantity) || 0;
          const unitOriginal = Number(item.unitPriceOriginal) || 0;
          const unitFinal = Number(item.unitPriceFinal) || 0;
          const unitDiscountPct =
            typeof item.unitDiscountPct === "number"
              ? item.unitDiscountPct
              : undefined;
          const lineSubtotal = Number(item.lineSubtotal) || 0;
          const lineDiscount = Number(item.lineDiscount) || 0;
          const lineTotal = Number(item.lineTotal) || 0;

          return {
            ...item,
            productDetails: productMap.get(String(item.productId)) || null,
            humanPricing: {
              "product real price": fmtBDT(unitOriginal),
              "discount x %": fmtPct(unitDiscountPct),
              "after discount product price": fmtBDT(unitFinal),
              quantity: qty,
              "quantity x final unit = line total": `${qty} × ${fmtBDT(
                unitFinal
              )} = ${fmtBDT(lineTotal)}`,
              // More readable names for line-level totals
              "regular price": fmtBDT(lineSubtotal),
              "total product discount": `- ${fmtBDT(lineDiscount)}`,
              "after discount price": fmtBDT(lineTotal),
            },
          };
        });
      }
      if (order?.totals) {
        const subtotal = Number(order.totals.subtotal) || 0;
        const itemDiscountTotal = Number(order.totals.itemDiscountTotal) || 0;
        const couponDiscount = Number(order.totals.couponDiscount) || 0;
        const shippingTotal = Number(order.totals.shippingTotal) || 0;
        const grandTotal = Number(order.totals.grandTotal) || 0;

        const afterProductDiscount = subtotal - itemDiscountTotal;
        const afterCouponDiscount = afterProductDiscount - couponDiscount;

        order.humanTotals = {
          "regular price": fmtBDT(subtotal),
          "total product discount": `- ${fmtBDT(itemDiscountTotal)}`,
          "after discount price": fmtBDT(afterProductDiscount),
          "coupon discount": `- ${fmtBDT(couponDiscount)}`,
          "after coupon discount": fmtBDT(afterCouponDiscount),
          shipping: fmtBDT(shippingTotal),
          "grand total": fmtBDT(grandTotal),
        };
      }
      return order;
    });

    return { items: enrichedOrders };
  },
  // async getAllOrders(query: {
  //   page?: number | string;
  //   limit?: number | string;
  //   sort?: string;
  //   status?: string;
  //   startDate?: string;
  //   endDate?: string;
  // }) {
  //   const { page, limit, skip, sort } = parsePagination(query);
  //   const filter: any = {};

  //   // Status filter
  //   if (query.status) filter.status = query.status;

  //   // Date range filter (important feature)
  //   if (query.startDate || query.endDate) {
  //     filter.createdAt = {};
  //     if (query.startDate) {
  //       const startDate = new Date(query.startDate);
  //       startDate.setHours(0, 0, 0, 0); // Start of day
  //       filter.createdAt.$gte = startDate;
  //     }
  //     if (query.endDate) {
  //       const endDate = new Date(query.endDate);
  //       endDate.setHours(23, 59, 59, 999); // End of day
  //       filter.createdAt.$lte = endDate;
  //     }
  //   }

  //   const [orders, total] = await Promise.all([
  //     Order.find(filter)
  //       .populate({
  //         path: "userId",
  //         select: "name email phone picture address role createdAt",
  //         model: "User",
  //       })
  //       .sort(sort)
  //       .skip(skip)
  //       .limit(limit)
  //       .lean(),
  //     Order.countDocuments(filter),
  //   ]);

  //   // Manually populate product details for each order item
  //   const productIds = new Set<string>();
  //   orders.forEach((order: any) => {
  //     if (order.items && Array.isArray(order.items)) {
  //       order.items.forEach((item: any) => {
  //         if (item.productId) {
  //           productIds.add(String(item.productId));
  //         }
  //       });
  //     }
  //   });

  //   const products = await Product.find({
  //     _id: { $in: Array.from(productIds) },
  //   })
  //     .select("name slug images")
  //     .lean();

  //   const productMap = new Map(products.map((p: any) => [String(p._id), p]));

  //   // Enrich orders with product details
  //   const enrichedOrders = orders.map((order: any) => {
  //     if (order.items && Array.isArray(order.items)) {
  //       order.items = order.items.map((item: any) => {
  //         const product = productMap.get(String(item.productId));
  //         return {
  //           ...item,
  //           productDetails: product || null,
  //         };
  //       });
  //     }
  //     return order;
  //   });

  //   const meta = buildMeta(total, page, limit);
  //   return { items: enrichedOrders, meta };
  // },
  async getOrderById(id: string) {
    const order = await Order.findById(id).lean();
    if (!order) {
      const err: any = new Error("Order not found");
      err.status = 404;
      throw err;
    }
    return order;
  },
  async getOrderBySlug(slug: string) {
    const order = await Order.findOne({ order_slug: slug }).lean();
    if (!order) {
      const err: any = new Error("Order not found");
      err.status = 404;
      throw err;
    }
    return order;
  },
};
