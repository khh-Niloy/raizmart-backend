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
  roleBasedProtection(Role.ADMIN, Role.USER),
  userController.getUser
);

userRoutes.get(
  "/admins",
  roleBasedProtection(Role.ADMIN),
  userController.getAllAdmins
);

userRoutes.get(
  "/order-summary",
  roleBasedProtection(Role.ADMIN),
  userController.getUsersOrderDetails
);

userRoutes.post(
  "/create-admin",
  roleBasedProtection(Role.ADMIN),
  zodValidation(createAdminZodSchema),
  userController.createAdmin
);

userRoutes.patch(
  "/update-role",
  roleBasedProtection(Role.ADMIN),
  zodValidation(updateRoleZodSchema),
  userController.updateRole
);

userRoutes.patch(
  "/me",
  roleBasedProtection(Role.ADMIN, Role.USER),
  zodValidation(updateUserZodSchema),
  userController.updateUser
);
