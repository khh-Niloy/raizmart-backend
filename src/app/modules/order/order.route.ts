import { Router } from "express";
import { orderController } from "./order.controller";
import { zodValidation } from "../../middleware/zodValidate";
import { createOrderZodSchema } from "./order.validation";
import { roleBasedProtection } from "../../middleware/roleBasedProtection";
import { Role } from "../user/user.interface";

export const orderRoutes = Router();

// Create order (authenticated only so userId is saved)
orderRoutes.post(
  "/",
  roleBasedProtection(...Object.values(Role)),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  zodValidation(createOrderZodSchema as any),
  orderController.createOrder
);

// Get my orders (authenticated user)
orderRoutes.get("/my", roleBasedProtection(...Object.values(Role)), orderController.getMyOrders);

// Admin: Get all orders (no pagination)
orderRoutes.get("/", roleBasedProtection(Role.ADMIN), orderController.getAllOrdersNoPagination);

// Admin: Download orders as PDF (requires date range)
orderRoutes.get("/download-pdf", roleBasedProtection(Role.ADMIN), orderController.downloadOrdersPDF);

// Admin: Search orders by user info (name, email, or phone)
orderRoutes.get("/search", roleBasedProtection(Role.ADMIN), orderController.searchOrdersByUser);

// Get order details by Slug (owner or admin) - must be before /:id
orderRoutes.get(
  "/slug/:slug",
  roleBasedProtection(...Object.values(Role)),
  orderController.getOrderBySlug
);

// Get order details by ID (owner or admin)
orderRoutes.get("/:id", roleBasedProtection(...Object.values(Role)), orderController.getOrderById);


