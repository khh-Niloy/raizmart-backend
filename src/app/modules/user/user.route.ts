import { Router } from "express";
import { zodValidation } from "../../middleware/zodValidate";
import { userCreateZodSchema } from "./user.validation";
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
