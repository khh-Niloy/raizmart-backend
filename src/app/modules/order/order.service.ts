import { Types } from "mongoose";
import { Product } from "../product/product.model";
import { Order } from "./order.model";
import { IOrder, OrderItem } from "./order.interface";
import { Coupon } from "../coupon/coupon.model";
import { User } from "../user/user.model";
import { IUser } from "../user/user.interface";
import { parsePagination, buildMeta } from "../../utils/pagination";

type CreateOrderInput = {
  customer: any;
  payment: { method: string };
  delivery: { method: string; division?: string; charge?: number };
  cart: { sku: string; quantity: number }[];
  coupon?: { code?: string | null };
  idempotencyKey?: string;
  clientReferenceId?: string;
  notes?: string;
};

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
const fmtPct = (p?: number): string => (typeof p === "number" ? `${round2(p)}%` : "0%");

const generateOrderSlug = (): string => {
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ORD-${ts}-${rnd}`;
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

  for (const cartItem of body.cart) {
    const rec = skuToRecord.get(cartItem.sku);
    if (!rec) {
      throw new Error(`Invalid SKU: ${cartItem.sku}`);
    }
    const { product, variant } = rec;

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
      const colorAttr = variant.attributeCombination.find((a: any) => a.attributeType === "color");
      if (colorAttr) {
        const attr = (product.attributes || []).find((a: any) => a.type === "color");
        const val = attr?.values?.find((v: any) => v.value === colorAttr.attributeValue);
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
  const itemDiscountTotal = round2(items.reduce((s, it) => s + it.lineDiscount, 0));
  const subtotalAfterItemDiscount = round2(itemSubtotal - itemDiscountTotal);

  // Coupon application (by code text from client)
  let couponDiscount = 0;
  const rawCode = body.coupon?.code ?? null;
  if (rawCode && typeof rawCode === "string" && rawCode.trim() !== "") {
    const code = rawCode.trim().toUpperCase();
    const now = new Date();
    const coupon = await Coupon.findOne({ code, status: "active", startDate: { $lte: now }, endDate: { $gte: now } }).lean();
    if (coupon) {
      if (coupon.discountType === "PERCENT") {
        couponDiscount = round2(subtotalAfterItemDiscount * (coupon.discountValue / 100));
      } else {
        couponDiscount = round2(Math.min(coupon.discountValue, subtotalAfterItemDiscount));
      }
    }
  }
  const discountTotal = round2(itemDiscountTotal + couponDiscount);

  // Shipping: compute by division when COURIER (Dhaka=60, otherwise=120). Ignore client charge
  const resolveDivision = (d?: string) => (d || "").trim().toLowerCase();
  const normalizedDivision = resolveDivision(body.delivery?.division);
  const shippingTotal = body.delivery.method === "COURIER" ? (normalizedDivision === "dhaka" ? 60 : 120) : 0;

  const grandTotal = round2(itemSubtotal - discountTotal + shippingTotal);

  const orderDoc: Partial<IOrder> = {
    order_slug: generateOrderSlug(),
    userId: userId ? new Types.ObjectId(userId) : undefined,
    status: "REQUESTED",
    currency: "BDT",
    customer: body.customer,
    delivery: { method: body.delivery.method, division: normalizedDivision, charge: shippingTotal },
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
    idempotencyKey: body.idempotencyKey,
    clientReferenceId: body.clientReferenceId,
    notes: body.notes,
  } as any;

  const created = await Order.create(orderDoc);
  return created;
};

export const orderService = {
  createOrderService,
  async getUserOrders(userId: string, query: { page?: number | string; limit?: number | string; sort?: string }) {
    const { page, limit, skip, sort } = parsePagination(query);
    const [items, total] = await Promise.all([
      Order.find({ userId })
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments({ userId }),
    ]);
    const meta = buildMeta(total, page, limit);
    return { items, meta };
  },
  async getAllOrdersNoPagination(query: { sort?: string; status?: string; startDate?: string; endDate?: string }) {
    const { sort } = parsePagination({ sort: query.sort });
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
    orders.forEach((order: any) => {
      if (order.items && Array.isArray(order.items)) {
        order.items.forEach((item: any) => {
          if (item.productId) productIds.add(String(item.productId));
        });
      }
    });

    const products = await Product.find({ _id: { $in: Array.from(productIds) } })
      .select("name slug images")
      .lean();
    const productMap = new Map(products.map((p: any) => [String(p._id), p]));

    const enrichedOrders = orders.map((order: any) => {
      if (order.items && Array.isArray(order.items)) {
        order.items = order.items.map((item: any) => {
          const qty = Number(item.quantity) || 0;
          const unitOriginal = Number(item.unitPriceOriginal) || 0;
          const unitFinal = Number(item.unitPriceFinal) || 0;
          const unitDiscountPct = typeof item.unitDiscountPct === "number" ? item.unitDiscountPct : undefined;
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
              "quantity": qty,
              "quantity x final unit = line total": `${qty} × ${fmtBDT(unitFinal)} = ${fmtBDT(lineTotal)}`,
              "line subtotal": fmtBDT(lineSubtotal),
              "line discount": `- ${fmtBDT(lineDiscount)}`,
              "line total": fmtBDT(lineTotal),
            },
          };
        });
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
  
  async searchOrdersByUser(query: {
    searchTerm: string;
    page?: number | string;
    limit?: number | string;
    sort?: string;
  }) {
    const { page, limit, skip, sort } = parsePagination(query);
    
    // Search for users matching the search term (name, email, or phone)
    const searchRegex = new RegExp(query.searchTerm, "i");
    const matchingUsers = await User.find({
      $or: [
        { name: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
      ],
      isDeleted: false,
    }).select("_id").lean();
    
    const userIds = matchingUsers.map((u) => u._id);
    
    // If no users found, return empty result
    if (userIds.length === 0) {
      return {
        items: [],
        users: [],
        meta: buildMeta(0, page, limit),
      };
    }
    
    // Find all orders for these users
    const filter: any = { userId: { $in: userIds } };
    
    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate({
          path: "userId",
          select: "name email phone picture address role createdAt",
          model: "User",
        })
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments(filter),
    ]);
    
    // Manually populate product details for each order item
    const productIds = new Set<string>();
    orders.forEach((order: any) => {
      if (order.items && Array.isArray(order.items)) {
        order.items.forEach((item: any) => {
          if (item.productId) {
            productIds.add(String(item.productId));
          }
        });
      }
    });
    
    const products = await Product.find({
      _id: { $in: Array.from(productIds) },
    })
      .select("name slug images")
      .lean();
    
    const productMap = new Map(products.map((p: any) => [String(p._id), p]));
    
    // Enrich orders with product details
    const enrichedOrders = orders.map((order: any) => {
      if (order.items && Array.isArray(order.items)) {
        order.items = order.items.map((item: any) => {
          const product = productMap.get(String(item.productId));
          return {
            ...item,
            productDetails: product || null,
          };
        });
      }
      return order;
    });
    
    // Get user details for the matching users
    const userDetails = (await User.find({
      _id: { $in: userIds },
    })
      .select("name email phone picture address role createdAt")
      .lean()) as IUser[];
    
    // Calculate order behaviors for each user
    const userOrderBehaviors = await Promise.all(
      userDetails.map(async (user: IUser) => {
        const userOrders = await Order.find({ userId: user._id })
          .select("status totals.grandTotal createdAt")
          .lean();
        
        const totalOrders = userOrders.length;
        const totalSpent = userOrders.reduce((sum, order) => sum + (order.totals?.grandTotal || 0), 0);
        const averageOrderValue = totalOrders > 0 ? totalSpent / totalOrders : 0;
        
        // Count orders by status
        const statusCounts = userOrders.reduce((acc, order) => {
          acc[order.status] = (acc[order.status] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        
        // Get first and last order dates
        const orderDates = userOrders.map((o) => new Date(o.createdAt).getTime()).sort();
        const firstOrderDate = orderDates.length > 0 ? new Date(orderDates[0]) : null;
        const lastOrderDate = orderDates.length > 0 ? new Date(orderDates[orderDates.length - 1]) : null;
        
        return {
          user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            picture: user.picture,
            address: user.address,
            role: user.role,
            createdAt: user.createdAt,
          },
          orderStats: {
            totalOrders,
            totalSpent: Math.round(totalSpent * 100) / 100,
            averageOrderValue: Math.round(averageOrderValue * 100) / 100,
            statusCounts,
            firstOrderDate,
            lastOrderDate,
          },
        };
      })
    );
    
    const meta = buildMeta(total, page, limit);
    return {
      items: orders,
      users: userOrderBehaviors,
      meta,
    };
  },
};


