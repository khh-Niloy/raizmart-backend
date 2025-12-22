import { Types } from "mongoose";

export interface ISubSubCategory {
  _id?: string;
  name: string;
  slug: string;
  subcategory: Types.ObjectId; // parent subcategory
  isActive?: boolean;
  image?: string;
  isFeatured?: boolean;
}
