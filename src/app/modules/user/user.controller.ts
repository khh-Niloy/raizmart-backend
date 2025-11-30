import { Request, Response } from "express";
import { JwtPayload } from "jsonwebtoken";
import { userServices } from "./user.service";
import { cookiesService } from "../../utils/cookiesService";
import { logger } from "../../utils/logger";
import { getConditionalData } from "../../utils/responseHelper";
import { IUser } from "./user.interface";

const createUser = async (req: Request, res: Response) => {
  try {
    logger.log(req.body)
    const { newCreatedUser, accessToken, refreshToken } =
      await userServices.createUserService(req.body);

    cookiesService.setCookie(res, accessToken, refreshToken);

    res.status(201).json({
      success: true,
      message: "User created successfully",
      data: getConditionalData(newCreatedUser),
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: getConditionalData(err),
    });
  }
};

const getUser = async (req: Request, res: Response) => {
  try {
    const { userId } = (req.user as JwtPayload) || {};
    const user = await userServices.getUserService(userId as string);
    res.status(200).json({
      success: true,
      message: "User fetched successfully",
      data: getConditionalData(user),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: getConditionalData(error),
    });
  }
};

const updateUser = async (req: Request, res: Response) => {
  try {
    const { userId } = (req.user as JwtPayload) || {};
    const updatedUser = await userServices.updateUserService(userId as string, req.body);
    res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: getConditionalData(updatedUser),
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("not found") 
      ? 404 
      : errorMessage.includes("already exists") 
      ? 409 
      : 400;
    res.status(statusCode).json({
      success: false,
      message: errorMessage,
    });
  }
};

const getAllAdmins = async (_req: Request, res: Response) => {
  try {
    const admins = await userServices.getAllAdminsService();
    res.status(200).json({
      success: true,
      message: "Admins fetched successfully",
      data: getConditionalData(admins),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: getConditionalData(error),
    });
  }
};

const createAdmin = async (req: Request, res: Response) => {
  try {
    const admin = await userServices.createAdminService(req.body);
    res.status(201).json({
      success: true,
      message: "Admin created/updated successfully",
      data: getConditionalData(admin),
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("not found")
      ? 404
      : errorMessage.includes("already exists") || errorMessage.includes("required")
      ? 400
      : 500;
    res.status(statusCode).json({
      success: false,
      message: errorMessage,
    });
  }
};

const updateRole = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    const { userId } = (req.user as JwtPayload) || {};
    
    // Get the requester's full user data to verify they are admin
    const requesterUser = await userServices.getUserService(userId as string);
    
    const updatedUser = await userServices.updateRoleService(email, requesterUser);
    res.status(200).json({
      success: true,
      message: "User role updated successfully from ADMIN to USER",
      data: getConditionalData(updatedUser),
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("not found")
      ? 404
      : errorMessage.includes("not an admin") || errorMessage.includes("Only admins")
      ? 403
      : 500;
    res.status(statusCode).json({
      success: false,
      message: errorMessage,
    });
  }
};

const getUsersOrderDetails = async (req: Request, res: Response) => {
  try {
    const { top, period, startDate, endDate } = req.query;
    const topCount = top !== undefined ? Number(top) : undefined;
    const parsedTop =
      typeof topCount === "number" && Number.isFinite(topCount) && topCount > 0
        ? Math.round(topCount)
        : undefined;

    const details = await userServices.getUsersOrderDetailsService({
      topCount: parsedTop,
      period:
        period === "day" || period === "week" || period === "month"
          ? period
          : undefined,
      startDate: typeof startDate === "string" ? startDate : undefined,
      endDate: typeof endDate === "string" ? endDate : undefined,
    });
    res.status(200).json({
      success: true,
      message: "User order details fetched successfully",
      data: getConditionalData(details),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: getConditionalData(error),
    });
  }
};

export const userController = {
  createUser,
  getUser,
  updateUser,
  getAllAdmins,
  createAdmin,
  updateRole,
  getUsersOrderDetails,
};
