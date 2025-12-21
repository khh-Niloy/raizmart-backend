import { Request, Response } from "express";
import { JwtPayload } from "jsonwebtoken";
import { userServices } from "./user.service";
import { cookiesService } from "../../utils/cookiesService";
import { logger } from "../../utils/logger";
import { getConditionalData } from "../../utils/responseHelper";
import { orderService } from "../order/order.service";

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

const getUsersOrderSummary = async (req: Request, res: Response) => {
  try {
    const top = req.query.top ? Number(req.query.top) : undefined;
    const period = req.query.period as "day" | "week" | "month" | undefined;
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;

    const data = await orderService.getUsersOrderSummary({
      ...(top && top > 0 ? { top } : {}),
      ...(period ? { period } : {}),
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
    });

    res.status(200).json({
      success: true,
      message: "User order summary fetched",
      data,
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to fetch user order summary",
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
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to update user",
    });
  }
};

export const userController = {
  createUser,
  getUser,
  updateUser,
  getUsersOrderSummary,
};
