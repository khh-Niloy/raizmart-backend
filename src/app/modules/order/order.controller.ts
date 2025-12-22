import { Request, Response } from "express";
import {
  bulkUpdateOrderStatusZodSchema,
  createOrderZodSchema,
  updateOrderStatusZodSchema,
} from "./order.validation";
import { orderService } from "./order.service";
import { logger } from "../../utils/logger";
import { getConditionalData } from "../../utils/responseHelper";
import { generateOrdersPDF } from "../../utils/pdfGenerator";

const createOrder = async (req: Request, res: Response) => {
  try {
    const parsed = await createOrderZodSchema.parseAsync(req.body);

    // Optional user via JWT middleware
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const userId = (req.user as any)?.userId as string | undefined;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const order = await orderService.createOrderService(parsed, userId);

    res.status(201).json({
      success: true,
      message: "Order created",
      data: getConditionalData(order),
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    const message = error?.issues?.[0]?.message || error?.message || "Failed to create order";
    res.status(400).json({ success: false, message });
  }
};

const getMyOrders = async (req: Request, res: Response) => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const userId = (req.user as any)?.userId as string | undefined;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    logger.log(userId);
    const data = await orderService.getUserOrders(userId, {
      page: req.query.page as string | undefined,
      limit: req.query.limit as string | undefined,
      sort: req.query.sort as string | undefined,
      status: req.query.status as string | undefined,
    });
    const responseData = {
      ...data,
      items: getConditionalData(data.items) as typeof data.items | null,
    };
    res.status(200).json({ success: true, message: "Orders fetched", ...responseData });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message || "Failed to fetch orders" });
  }
};

// const getAllOrders = async (req: Request, res: Response) => {
//   try {
//     const data = await orderService.getAllOrders({
//       page: req.query.page as string | undefined,
//       limit: req.query.limit as string | undefined,
//       sort: req.query.sort as string | undefined,
//       status: req.query.status as string | undefined,
//       startDate: req.query.startDate as string | undefined,
//       endDate: req.query.endDate as string | undefined,
//     });
//     res.status(200).json({ success: true, message: "Orders fetched", ...data });
//   } catch (error: any) {
//     res.status(400).json({ success: false, message: error.message || "Failed to fetch orders" });
//   }
// };

const getAllOrdersNoPagination = async (req: Request, res: Response) => {
  try {
    const data = await orderService.getAllOrdersNoPagination({
      sort: req.query.sort as string | undefined,
      status: req.query.status as string | undefined,
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
    });
    const responseData = {
      ...data,
      items: getConditionalData(data.items) as typeof data.items | null,
    };
    res.status(200).json({ success: true, message: "Orders fetched", ...responseData });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message || "Failed to fetch orders" });
  }
};

const getOrderById = async (req: Request, res: Response) => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const user = (req.user as any) || {};
    const order = await orderService.getOrderById(req.params.id);
    const isAdmin = user?.role === "ADMIN";
    const isOwner = user?.userId && order.userId && String(order.userId) === String(user.userId);
    if (!isAdmin && !isOwner) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    res.status(200).json({ success: true, message: "Order fetched", data: getConditionalData(order) });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    const status = error.status || 400;
    res.status(status).json({ success: false, message: error.message || "Failed to fetch order" });
  }
};

const getOrderBySlug = async (req: Request, res: Response) => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const user = (req.user as any) || {};
    const order = await orderService.getOrderBySlug(req.params.slug);
    const isAdmin = user?.role === "ADMIN";
    const isOwner = user?.userId && order.userId && String(order.userId) === String(user.userId);
    if (!isAdmin && !isOwner) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    res.status(200).json({ success: true, message: "Order fetched", data: getConditionalData(order) });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    const status = error.status || 400;
    res.status(status).json({ success: false, message: error.message || "Failed to fetch order" });
  }
};

const searchOrdersByUser = async (req: Request, res: Response) => {
  try {
    const searchTerm = req.query.searchTerm as string | undefined;
    if (!searchTerm || searchTerm.trim() === "") {
      return res.status(400).json({ success: false, message: "Search term is required" });
    }

    const startedAt = Date.now();
    const pageStr = req.query.page as string | undefined;
    const limitStr = req.query.limit as string | undefined;
    const sort = req.query.sort as string | undefined;

    const data = await orderService.searchOrdersByUser({
      searchTerm: searchTerm.trim(),
      page: pageStr,
      limit: limitStr,
      sort,
      status: req.query.status as string | undefined,
    });

    const durationMs = Date.now() - startedAt;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const actor = (req.user as any) || {};
    const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.ip;
    const userAgent = req.headers["user-agent"] as string | undefined;

    // Fire-and-forget logging; do not block response
    void orderService.logOrderSearch({
      actorId: actor?.userId,
      actorRole: actor?.role,
      ip,
      userAgent,
      searchTerm: searchTerm.trim(),
      page: pageStr ? Number(pageStr) : undefined,
      limit: limitStr ? Number(limitStr) : undefined,
      sort,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      resultsCount: Array.isArray((data as any)?.items) ? (data as any).items.length : undefined,
      durationMs,
    });

    const responseData = {
      ...data,
      items: getConditionalData(data.items) as typeof data.items | null,
    };
    res.status(200).json({ success: true, message: "Orders searched successfully", ...responseData });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message || "Failed to search orders" });
  }
};

const updateOrderStatus = async (req: Request, res: Response) => {
  try {
    const parsed = await updateOrderStatusZodSchema.parseAsync(req.body);
    const orderId = req.params.id;
    const order = await orderService.updateOrderStatus(orderId, parsed.status);
    res.status(200).json({
      success: true,
      message: "Order status updated",
      data: getConditionalData(order),
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    const status = error.status || 400;
    const message = error?.issues?.[0]?.message || error?.message || "Failed to update order status";
    res.status(status).json({ success: false, message });
  }
};

const bulkUpdateOrderStatus = async (req: Request, res: Response) => {
  try {
    const { orderIds, status } = await bulkUpdateOrderStatusZodSchema.parseAsync(req.body);
    const result = await orderService.bulkUpdateOrderStatus(orderIds, status);
    res.status(200).json({
      success: true,
      message: `${result.successCount} orders updated successfully`,
      data: result,
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    const status = error.status || 400;
    const message = error?.issues?.[0]?.message || error?.message || "Failed to bulk update order status";
    res.status(status).json({
      success: false,
      message,
      errors: error.errors,
    });
  }
};

const downloadOrdersPDF = async (req: Request, res: Response) => {
  try {
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;

    // Get orders based on date range
    const data = await orderService.getAllOrdersNoPagination({
      sort: req.query.sort as string | undefined,
      status: req.query.status as string | undefined,
      startDate,
      endDate,
    });

    if (!data.items || data.items.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No orders found for the specified criteria",
      });
    }

    // Generate PDF
    const pdfBuffer = await generateOrdersPDF(data.items, {
      startDate,
      endDate,
    });

    // Set response headers for PDF download
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="orders-${startDate || "all"}-${endDate || "all"}.pdf"`
    );
    res.setHeader("Content-Length", pdfBuffer.length.toString());

    // Send PDF buffer
    res.status(200).send(pdfBuffer);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to generate PDF",
    });
  }
};

export const orderController = {
  createOrder,
  getMyOrders,
  // getAllOrders,
  getAllOrdersNoPagination,
  downloadOrdersPDF,
  getOrderById,
  getOrderBySlug,
  searchOrdersByUser,
  updateOrderStatus,
  bulkUpdateOrderStatus,
};


