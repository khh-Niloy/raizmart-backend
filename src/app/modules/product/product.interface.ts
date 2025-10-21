// src/types/product.ts
import { Types } from "mongoose";

export interface IVariant {
  sku: string;
  price: number; // Variant price
  stock: number; // Stock for this variant
  image: string; // Single image URL
  colorName: string;
  colorCode: string;
  storage?: string; // e.g., "128GB", "256GB"
  region?: string; // e.g., "USA", "EU", "BD"
  type?: string; // e.g., "WiFi", "WiFi + Cellular"
  network?: string; // e.g., "5G", "LTE"
}

export interface Specification {
  key: string; // e.g., "Resolution", "Battery Life"
  value: string; // e.g., "2560 x 1600", "12 hours"
}

export interface IProduct {
  _id?: string;
  name: string; // Product name
  slug: string; // for SEO & unique product URL
  category: Types.ObjectId;
  subCategory: Types.ObjectId;
  searchTags: string[]; // ref Category
  brand?: Types.ObjectId;
  description: any; // EditorJS JSON structure
  variants: IVariant[];
  specifications: Specification[];
  status: "active" | "inactive"; // product visibility
  createdAt: Date;
  updatedAt: Date;
}
