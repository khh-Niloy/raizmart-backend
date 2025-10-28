import { JwtPayload } from "jsonwebtoken";
import { NextFunction, Request, Response } from "express";
import { envVars } from "../config/env";
import { User } from "../modules/user/user.model";
import { jwtServices } from "../utils/jwt";

export const roleBasedProtection =
  (...roles: string[]) =>
  async (req: Request, res: Response, next: NextFunction) => {
    const accessToken = req.cookies.accessToken;

    if (!accessToken) {
      throw new Error("access token not found!");
    }

    const userInfoJWTAccessToken = jwtServices.verifyToken(
      accessToken,
      envVars.JWT_ACCESS_SECRET
    ) as JwtPayload;

    const user = await User.findOne({ email: userInfoJWTAccessToken.email });

    if (!user) {
      throw new Error("user found!");
    }

    if (user?.isDeleted) {
      throw new Error("user is deleted!");
    }

    if (!Object.values(roles).includes(userInfoJWTAccessToken.role)) {
      throw new Error("You are not permitted to view this route!!!");
    }

    req.user = userInfoJWTAccessToken;

    next();
  };
