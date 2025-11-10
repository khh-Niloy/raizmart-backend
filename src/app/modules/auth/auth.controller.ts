import { Request, Response } from "express";
import { JwtPayload } from "jsonwebtoken";
import { cookiesService } from "../../utils/cookiesService";
import { authService } from "./auth.service";
import { IUser } from "../user/user.interface";
import { jwtServices } from "../../utils/jwt";
import { envVars } from "../../config/env";
import { logger } from "../../utils/logger";
import { getConditionalData } from "../../utils/responseHelper";

const userLogin = async (req: Request, res: Response) => {
  try {
    const { user, accessToken, refreshToken } =
      await authService.userLoginService(req.body);

    cookiesService.setCookie(res, accessToken, refreshToken);

    res.status(200).json({
      success: true,
      message: "User logged in successfully",
      data: getConditionalData(user),
    });
  } catch (error) {
    logger.log(error);
    res.status(400).json({
      success: false,
      message: (error as Error).message,
    });
  }
};

// const getNewAccessToken = async (req: Request, res: Response) => {
//   try {
//     const refreshToken = req.cookies.refreshToken;
//     const newAccessToken = await authService.getNewAccessTokenService(
//       refreshToken as string
//     );
//     setCookie(res, newAccessToken.newAccessToken);

//     successResponse(res, {
//       statusCode: 201,
//       success: true,
//       message: "new accees token created",
//       data: newAccessToken,
//     });
//   } catch (error) {
//     console.log(error);
//     res.status(400).json({
//       success: false,
//       message: (error as Error).message,
//     });
//   }
// };

const userLogOut = async (req: Request, res: Response) => {
  try {
    logger.log("userLogOut");
    cookiesService.clearCookie(res);

    res.status(200).json({
      success: true,
      message: "User logged out successfully",
      data: null,
    });
  } catch (error) {
    logger.log(error);
    res.status(400).json({
      success: false,
      message: (error as Error).message,
    });
  }
};

const changePassword = async (req: Request, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };
    const payload = req.user as JwtPayload;

    await authService.changePassword(currentPassword, newPassword, payload);

    res.status(201).json({
      success: true,
      message: "password updated",
      data: null,
    });
  } catch (error) {
    logger.log(error);
    res.status(400).json({
      success: false,
      message: (error as Error).message,
    });
  }
};

// const setPassword = async (req: Request, res: Response) => {
//   try {
//     const { password } = req.body;
//     const userInfo = req.user;

//     await authService.setPassword(password, userInfo as JwtPayload);

//     successResponse(res, {
//       statusCode: 201,
//       success: true,
//       message: "password updated",
//       data: null,
//     });
//   } catch (error) {
//     console.log(error);
//     res.status(400).json({
//       success: false,
//       message: (error as Error).message,
//     });
//   }
// };

// const forgetPassword = async (req: Request, res: Response) => {
//   try {
//     const { email } = req.body;
//     await authService.forgetPasswordService(email);
//     // res.redirect(`${envVars.FRONTEND_URL}?email=${email}&token=${token}`)

//     successResponse(res, {
//       statusCode: 200,
//       success: true,
//       message: "email sent",
//       data: null,
//     });
//   } catch (error) {
//     console.log(error);
//     res.status(400).json({
//       success: false,
//       message: (error as Error).message,
//     });
//   }
// };

// const resetPassword = async (req: Request, res: Response) => {
//   try {
//     const {id, password} = req.body
//     const userInfo = req.user
//     await authService.resetPasswordService(id, password, userInfo as JwtPayload);

//     successResponse(res, {
//       statusCode: 201,
//       success: true,
//       message: "password reset and updated",
//       data: null,
//     });
//   } catch (error) {
//     console.log(error);
//     res.status(400).json({
//       success: false,
//       message: (error as Error).message,
//     });
//   }
// };

// ++++++++++++++++++++++++++++++ google ++++++++++++++++++++++++++++++

export const googleCallback = async (req: Request, res: Response) => {
  const user = req.user;
  // console.log(user);
  const redirectTo = (req.query.state ? req.query.state : "") as string;
  // console.log(redirectTo);

  let redirectPath = redirectTo;

  if (redirectPath.startsWith("/")) {
    redirectPath = redirectPath.slice(1);
  }

  const { _id, email, role } = user as Partial<IUser>;

  if (!user) {
    throw new Error("user not found");
  }

  const jwtPayload = {
    userId: _id,
    email: email,
    role: role,
  };

  const { accessToken, refreshToken } =
    jwtServices.generateAccessRefreshToken(jwtPayload);
  cookiesService.setCookie(res, accessToken, refreshToken);

  const redirectUrl = redirectPath
    ? `https://www.raizmart.com/${redirectPath}`
    : `https://www.raizmart.com/`;

  // logger.log("redirectUrl", redirectUrl);

  res.redirect(redirectUrl);
};

const resetPassword = async (req: Request, res: Response) => {
  try {
    const { email, newPassword } = req.body as {
      email: string;
      newPassword: string;
    };

    await authService.resetPasswordService(email, newPassword);

    res.status(200).json({
      success: true,
      message: "Password reset successfully",
      data: null,
    });
  } catch (error) {
    logger.log(error);
    res.status(400).json({
      success: false,
      message: (error as Error).message,
    });
  }
};

export const authController = {
  userLogin,
  //   getNewAccessToken,
  userLogOut,
  googleCallback,
  changePassword,
  resetPassword,
  //   setPassword,
  //   forgetPassword,
};
