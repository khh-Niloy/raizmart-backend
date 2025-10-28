import { Types } from "mongoose";

export interface ICategory {
  _id?: string;
  name: string;
  slug: string;
  subcategories?: Types.ObjectId[];
}


