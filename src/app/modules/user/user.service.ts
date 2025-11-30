import { IauthProvider, IUser, Role } from "./user.interface";
import { User } from "./user.model";
import { jwtServices } from "../../utils/jwt";
import { logger } from "../../utils/logger";
import { Order } from "../order/order.model";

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

const getAllAdminsService = async () => {
  const admins = await User.find({ role: Role.ADMIN, isDeleted: { $ne: true } });
  logger.log(admins);
  return admins;
};

const createAdminService = async (payload: Partial<IUser>) => {
  const { email, name, password, phone } = payload;

  if (!email) {
    throw new Error("Email is required");
  }

  // Check if user already exists with this email
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    // Update existing user's role to ADMIN
    const updatedUser = await User.findByIdAndUpdate(
      existingUser._id,
      { role: Role.ADMIN },
      { new: true, runValidators: true }
    );
    return updatedUser;
  }

  // Create new admin user
  if (!name || !password || !phone) {
    throw new Error("Name, password, and phone are required to create a new admin");
  }

  // Check if phone already exists
  const isPhoneExist = await User.findOne({ phone });
  if (isPhoneExist) {
    throw new Error("User already exists with this phone number");
  }

  const hashedPassword = await jwtServices.generateHashedPass(password as string);

  const authProvider: IauthProvider = {
    provider: "credential",
    providerId: email,
  };

  const newAdmin = await User.create({
    email,
    phone,
    password: hashedPassword,
    name,
    role: Role.ADMIN,
    auths: [authProvider],
  });

  return newAdmin;
};

const updateRoleService = async (email: string, requester: IUser) => {
  // First verify that the requester is an admin
  if (requester.role !== Role.ADMIN) {
    throw new Error("Only admins can update user roles");
  }

  // Find the user by email
  const userToUpdate = await User.findOne({ email });
  if (!userToUpdate) {
    throw new Error("User not found with this email");
  }

  // Update the user's role to USER
  const updatedUser = await User.findByIdAndUpdate(
    userToUpdate._id,
    { role: Role.USER },
    { new: true, runValidators: true }
  );

  if (!updatedUser) {
    throw new Error("Failed to update user role");
  }

  return updatedUser;
};

interface UserOrderDetailsOptions {
  topCount?: number;
  period?: "day" | "week" | "month";
  startDate?: string;
  endDate?: string;
}

const getUsersOrderDetailsService = async (
  options?: UserOrderDetailsOptions
) => {
  const baseMatch: Record<string, unknown> = {
    userId: { $ne: null },
  };

  // Custom date range has highest priority if both start and end are valid
  let hasDateFilter = false;
  const createdAtFilter: { $gte?: Date; $lte?: Date } = {};

  if (options?.startDate) {
    const start = new Date(options.startDate);
    if (!Number.isNaN(start.getTime())) {
      createdAtFilter.$gte = start;
      hasDateFilter = true;
    }
  }
  if (options?.endDate) {
    const end = new Date(options.endDate);
    if (!Number.isNaN(end.getTime())) {
      end.setHours(23, 59, 59, 999);
      createdAtFilter.$lte = end;
      hasDateFilter = true;
    }
  }

  // If no explicit date range, fall back to period presets
  if (!hasDateFilter && options?.period) {
    const now = new Date();
    let from = new Date(now);

    if (options.period === "day") {
      from.setHours(0, 0, 0, 0);
    } else if (options.period === "week") {
      const day = from.getDay();
      const diff = (day + 6) % 7;
      from.setDate(from.getDate() - diff);
      from.setHours(0, 0, 0, 0);
    } else if (options.period === "month") {
      from = new Date(from.getFullYear(), from.getMonth(), 1);
    }

    createdAtFilter.$gte = from;
    hasDateFilter = true;
  }

  if (hasDateFilter) {
    baseMatch.createdAt = createdAtFilter;
  }

  const [users, orderSummaries, userOrderHistories] = await Promise.all([
    User.find({ isDeleted: { $ne: true } })
      .select("name email phone role picture createdAt")
      .lean(),
    Order.aggregate([
      { $match: baseMatch },
      { $unwind: "$items" },
      {
        $group: {
          _id: { userId: "$userId", productId: "$items.productId" },
          productId: { $first: "$items.productId" },
          productName: { $first: "$items.productName" },
          productSlug: { $first: "$items.productSlug" },
          sku: { $first: "$items.sku" },
          images: { $first: "$items.images" },
          attributes: { $first: "$items.attributes" },
          totalQuantity: { $sum: "$items.quantity" },
          totalAmount: { $sum: "$items.lineTotal" },
        },
      },
      {
        $group: {
          _id: "$_id.userId",
          totalSpent: { $sum: "$totalAmount" },
          products: {
            $push: {
              productId: "$productId",
              productName: "$productName",
              productSlug: "$productSlug",
              sku: "$sku",
              images: "$images",
              attributes: "$attributes",
              totalQuantity: "$totalQuantity",
              totalAmount: "$totalAmount",
            },
          },
        },
      },
    ]),
    Order.aggregate([
      { $match: baseMatch },
      {
        $group: {
          _id: "$userId",
          orders: {
            $push: {
              orderId: "$_id",
              orderSlug: "$order_slug",
              createdAt: "$createdAt",
              grandTotal: "$totals.grandTotal",
            },
          },
        },
      },
    ]),
  ]);

  const summaryMap = new Map(
    orderSummaries.map((summary) => [
      summary._id?.toString(),
      {
        totalSpent: summary.totalSpent ?? 0,
        products: summary.products ?? [],
      },
    ])
  );

  const historyMap = new Map(
    userOrderHistories.map((history) => [
      history._id?.toString(),
      history.orders ?? [],
    ])
  );

  let result = users.map((user) => {
    const summary = summaryMap.get(user._id?.toString());
    const orderHistory = historyMap.get(user._id?.toString()) ?? [];
    return {
      user,
      totalSpent: summary?.totalSpent ?? 0,
      orderHistory: orderHistory.map((order: any) => ({
        orderId: order.orderId,
        orderSlug: order.orderSlug,
        createdAt: order.createdAt,
        grandTotal: Number(order.grandTotal) || 0,
      })),
      orderedProducts:
        summary?.products?.map((product: any) => ({
          ...product,
          totalQuantity: Number(product.totalQuantity) || 0,
          totalAmount: Number(product.totalAmount) || 0,
        })) ?? [],
    };
  });

  if (options?.topCount) {
    result = result
      .filter((entry) => entry.totalSpent > 0)
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, options.topCount);
  }

  return result;
};

export const userServices = {
  createUserService,
  getUserService,
  updateUserService,
  getAllAdminsService,
  createAdminService,
  updateRoleService,
  getUsersOrderDetailsService,
};
