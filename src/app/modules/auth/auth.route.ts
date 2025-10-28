import { Router } from "express";
import { authController } from "./auth.controller";

export const authRoutes = Router();

authRoutes.post("/login", authController.userLogin);

// authRoutes.post("/refresh-token", authController.getNewAccessToken);

authRoutes.post("/logout", authController.userLogOut);

// authRoutes.post("/change-password",
//   roleBasedProtection(...Object.values(Role)),
//   authController.changePassword
// );

// authRoutes.post("/set-password",
//   roleBasedProtection(...Object.values(Role)),
//   authController.setPassword
// );

// authRoutes.post("/forget-password", authController.forgetPassword)

// authRoutes.post("/reset-password", roleBasedProtection(...Object.values(Role)),  authController.resetPassword)