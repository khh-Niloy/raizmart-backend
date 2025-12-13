export enum Role {
  MASTER_ADMIN = "MASTER_ADMIN",
  ADMIN = "ADMIN",
  USER = "USER",
}

export interface IauthProvider {
  provider: "google" | "credential";
  providerId: string;
}

export interface IUser {
  _id?: string;
  name: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  phone?: string;
  picture?: string;
  address?: string;
  isDeleted?: boolean;
  isVerified?: boolean;
  role: Role;
  auths: IauthProvider[];
  // Mongoose timestamps (added by schema with timestamps: true)
  createdAt?: Date;
  updatedAt?: Date;
  //   wishlist: Types.ObjectId[];
  //   cart: Types.ObjectId[];
}
