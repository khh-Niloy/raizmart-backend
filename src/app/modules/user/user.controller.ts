import { Request, Response } from "express";
import { userServices } from "./user.service";
import { cookiesService } from "../../utils/cookiesService";

const createUser = async (req: Request, res: Response) => {
  try {
    console.log(req.body)
    // const { newCreatedUser, accessToken, refreshToken } =
    //   await userServices.createUserService(req.body);

    // cookiesService.setCookie(res, accessToken, refreshToken);

    // res.status(201).json({
    //   success: true,
    //   message: "User created successfully",
    //   data: newCreatedUser,
    // });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err,
    });
  }
};

const getUser = async (req: Request, res: Response) => {
  try {
    const user = await userServices.getUserService(req.user.userId);
    res.status(200).json({
      success: true,
      message: "User fetched successfully",
      data: user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error,
    });
  }
};

export const userController = {
  createUser,
  getUser,
};
