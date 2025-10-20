// src/types/product.ts
import { Types } from "mongoose";

interface productColor{
    name: string;
    colorCode?: string;
    colorImage?: string;
}

export interface IVariant {
  _id?: string;
  productCode: string;             // Unique identifier for variant (e.g., IP17-256-BLK)
  price: number;                   // Variant price
  stock: number;                   // Stock for this variant
  images: string[];                // URLs

  color?: productColor;
  storage?: string;          // e.g., "128GB", "256GB"
  region?: string;           // e.g., "USA", "EU", "BD"
  type?: string;            // e.g., "WiFi", "WiFi + Cellular"
  network?: string;         // e.g., "5G", "LTE"
}

export interface Specification {
    key: string;            // e.g., "Resolution", "Battery Life"
    value: string;          // e.g., "2560 x 1600", "12 hours"
  }

export interface IProduct {
  _id?: string;
  name: string;                                // e.g. "iPhone 17 Pro"
  slug: string;                                // for SEO & unique product URL
  category: Types.ObjectId;                    // ref Category
  brand?: string;
  description: any;                            // EditorJS JSON structure
  thumbnail: string;
  variants: IVariant[];
  specifications: Specification[];      
  status: "active" | "inactive";               // product visibility
  lowStockThreshold?: number;
}
