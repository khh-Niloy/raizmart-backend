import { Types } from "mongoose";

export interface ICategory {
  _id?: string;
  name: string;
  slug: string;
  image?: string;
  subcategories?: Types.ObjectId[];
}


