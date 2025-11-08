import { Types } from "mongoose";

export interface IBlog {
  _id?: string;
  slug: string;
  blogTitle: string;
  category: Types.ObjectId; // ref BlogCategory
  tags: string[];
  image: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  blogContent: any; // EditorJS JSON structure like product description
  status: "active" | "inactive";
}
