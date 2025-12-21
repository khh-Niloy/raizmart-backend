import { Types } from "mongoose";

export interface ICategory {
  _id?: string;
  name: string;
  slug: string;
  image?: string;
  isFeatured?: boolean;
  subcategories?: Types.ObjectId[];
}


