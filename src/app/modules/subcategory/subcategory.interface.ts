import { Types } from "mongoose";

export interface ISubcategory {
  _id?: string;
  name: string;
  slug: string;
  category: Types.ObjectId; // parent category
  subSubcategories?: Types.ObjectId[]; // child sub-sub-categories
  image?: string;
  isFeatured?: boolean;
}


