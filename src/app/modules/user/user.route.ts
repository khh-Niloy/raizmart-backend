import { Router } from "express";
import { zodValidation } from "../../middleware/zodValidate";
import { userCreateZodSchema, updateUserZodSchema, createAdminZodSchema, updateRoleZodSchema } from "./user.validation";
import { userController } from "./user.controller";
import { roleBasedProtection } from "../../middleware/roleBasedProtection";
import { Role } from "./user.interface";

export const userRoutes = Router();

userRoutes.post(
  "/register",
  zodValidation(userCreateZodSchema),
  userController.createUser
);

userRoutes.get(
  "/me",
  roleBasedProtection(Role.MASTER_ADMIN, Role.ADMIN, Role.USER),
  userController.getUser
);

userRoutes.patch(
  "/me",
  roleBasedProtection(Role.MASTER_ADMIN, Role.ADMIN, Role.USER),
  zodValidation(updateUserZodSchema),
  userController.updateUser
);

// Admin: Get users order summary (only delivered orders)
userRoutes.get(
  "/order-summary",
  roleBasedProtection(Role.MASTER_ADMIN, Role.ADMIN),
  userController.getUsersOrderSummary
);
