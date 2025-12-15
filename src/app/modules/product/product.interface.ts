// src/types/product.ts
import { Types } from "mongoose";

// Tech-focused attribute types
export enum TechAttributeTypes {
  COLOR = "color",
  STORAGE = "storage", 
  RAM = "ram",
  SCREEN_SIZE = "screen_size",
  CONNECTIVITY = "connectivity",
  COMPATIBILITY = "compatibility",
  MATERIAL = "material",
  CAPACITY = "capacity",
  REGION = "region",
  NETWORK = "network",
  TYPE = "type",
  SIM = "sim"
}

// Attribute value interface (for attribute pool)
export interface IAttributeValue {
  label: string; // "Space Black", "256GB", "US"
  value: string; // "space-black", "256gb", "us"
  colorCode?: string; // Only for color attributes
  images?: string[]; // Only for color attributes (multiple images per color)
  isDefault?: boolean; // Mark default selection
}

// Product attribute interface (defines available options)
export interface IProductAttribute {
  name: string; // "Color", "Storage", "RAM"
  type: TechAttributeTypes;
  values: IAttributeValue[];
  isRequired: boolean;
  displayOrder: number; // For frontend ordering
}

// Manual variant (created by admin, not auto-generated)
export interface IVariant {
  sku: string; // Manual or auto-generated
  attributeCombination: {
    attributeName: string; // "Color"
    attributeType: TechAttributeTypes; // "color"
    attributeValue: string; // "space-black"
    attributeLabel: string; // "Space Black"
  }[];
  finalPrice: number | string; // Can be a number or a label like "TBA"
  discountPercentage?: number; // Discount percentage (e.g., 10 for 10%)
  discountedPrice?: number; // Price after discount applied
  stock: number;
  isActive: boolean;
}

// For creating variants manually
export interface ICreateVariant {
  attributeSelections: {
    attributeType: TechAttributeTypes;
    selectedValue: string; // value from attribute pool
  }[];
  price: number | string; // Allow numeric price or non-numeric like "TBA"
  discountPercentage?: number; // Discount percentage (e.g., 10 for 10%)
  discountedPrice?: number; // Price after discount applied
  stock: number;
  isActive?: boolean;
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
  subSubCategory?: Types.ObjectId;
  // Optional: allow multiple category/subcategory associations
  categoryAssignments?: {
    category: Types.ObjectId;
    subCategory: Types.ObjectId;
    subSubCategory?: Types.ObjectId;
  }[];
  searchTags: string[];
  brand?: Types.ObjectId;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  description: any; // EditorJS JSON structure
  attributes: IProductAttribute[]; // Attribute pool (Color, Storage, etc.)
  variants: IVariant[]; // Manually created variants from attribute pool
  specifications: Specification[];
  status: "active" | "inactive";
  isFeatured?: boolean; // Featured product flag
  // Product-level gallery images (separate from attribute-bound images)
  images?: string[];
  // Description images for product description section (multiple images)
  descriptionImages?: string[];
  // Video link for product video
  video?: string;
  // Optional simple pricing without variants/attributes
  price?: number | string; // allow non-numeric like "TBA"
  stock?: number;
  // Optional simple discount fields
  discountPercentage?: number;
  discountedPrice?: number;
  createdAt: Date;
  updatedAt: Date;
  isFreeDelivery?: boolean;
  isTrending?: boolean;
  isNewArrival?: boolean;
  isBrandProduct?: boolean;
  isWarrantyAvailable?: boolean;
}
