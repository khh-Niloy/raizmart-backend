import { IauthProvider, IUser } from "./user.interface";
import { User } from "./user.model";
import { jwtServices } from "../../utils/jwt";
import { logger } from "../../utils/logger";

const createUserService = async (playLoad: Partial<IUser>) => {
  const { email, phone, password, confirmPassword, name } = playLoad;

  if (password !== confirmPassword) {
    throw new Error("Password and confirm password do not match");
  }

  if (!email && !phone) {
    throw new Error("Either email or phone is required");
  }

  if (email) {
    const isEmailExist = await User.findOne({ email });
    if (isEmailExist) {
      throw new Error("User already exist with this email");
    }
  }

  if (phone) {
    const isPhoneExist = await User.findOne({ phone });
    if (isPhoneExist) {
      throw new Error("User already exist with this phone");
    }
  }

  const hashedPassword = await jwtServices.generateHashedPass(
    password as string
  );

  const authProvider: IauthProvider = {
    provider: "credential",
    providerId: (email || phone) as string,
  };
  logger.log(authProvider);

  const newCreatedUser = await User.create({
    email,
    phone,
    password: hashedPassword,
    name,
    auths: [authProvider],
  });

  logger.log(newCreatedUser);
  const jwtPayload = {
    userId: newCreatedUser._id,
    email: newCreatedUser.email,
    phone: newCreatedUser.phone,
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

const updateUserService = async (userId: string, payload: Partial<IUser>) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new Error("User not found");
  }

  const updateData: Partial<IUser> = {};

  // Handle name update
  if (payload.name !== undefined) {
    updateData.name = payload.name;
  }

  // Handle email update - check if email already exists (excluding current user)
  if (payload.email !== undefined) {
    const existingUser = await User.findOne({ 
      email: payload.email,
      _id: { $ne: userId }
    });
    if (existingUser) {
      throw new Error("User already exists with this email");
    }
    updateData.email = payload.email;
  }

  // Handle phone update - check if phone already exists (excluding current user)
  if (payload.phone !== undefined) {
    const existingUser = await User.findOne({ 
      phone: payload.phone,
      _id: { $ne: userId }
    });
    if (existingUser) {
      throw new Error("User already exists with this phone");
    }
    updateData.phone = payload.phone;
  }

  // If no fields to update, return current user
  if (Object.keys(updateData).length === 0) {
    return user;
  }

  // Update the user
  const updatedUser = await User.findByIdAndUpdate(
    userId,
    updateData,
    { new: true, runValidators: true }
  );

  if (!updatedUser) {
    throw new Error("Failed to update user");
  }

  return updatedUser;
};

export const userServices = {
  createUserService,
  getUserService,
  updateUserService,
};
