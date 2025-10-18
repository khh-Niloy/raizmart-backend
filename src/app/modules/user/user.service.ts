import { IauthProvider, IUser } from "./user.interface";
import { User } from "./user.model";
import { jwtServices } from "../../utils/jwt";

const createUserService = async (playLoad: Partial<IUser>) => {
  const { email, password, confirmPassword, name } = playLoad;

  if (password !== confirmPassword) {
    throw new Error("Password and confirm password do not match");
  }

  const isUserExist = await User.findOne({ email });
  if (isUserExist) {
    throw new Error("User already exist");
  }

  const hashedPassword = await jwtServices.generateHashedPass(
    password as string
  );

  const authProvider: IauthProvider = {
    provider: "credential",
    providerId: email as string,
  };

  const newCreatedUser = await User.create({
    email,
    password: hashedPassword,
    name,
    auths: [authProvider],
  });
  
  const jwtPayload = {
    userId: newCreatedUser._id,
    email: newCreatedUser.email,
    role: newCreatedUser.role,
  };

  const { accessToken, refreshToken } = jwtServices.generateAccessRefreshToken(jwtPayload)

  return {newCreatedUser, accessToken, refreshToken};
};

const getUserService = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new Error("User not found");
  }
  return user;
};

export const userServices = {
  createUserService,
  getUserService,
};
