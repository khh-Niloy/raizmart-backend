import { model, Schema } from "mongoose";
import {
  IProduct,
  IVariant,
  IProductAttribute,
  IAttributeValue,
  Specification,
  TechAttributeTypes,
} from "./product.interface";

const attributeValueSchema = new Schema<IAttributeValue>(
  {
    label: { type: String, required: true }, // "Space Black", "256GB"
    value: { type: String, required: true }, // "space-black", "256gb"
    colorCode: { type: String }, // Only for color attributes
    images: [{ type: String }], // Only for color attributes
    isDefault: { type: Boolean, default: false },
  },
  {
    versionKey: false,
    _id: false,
  }
);

const productAttributeSchema = new Schema<IProductAttribute>(
  {
    name: { type: String, required: true }, // "Color", "Storage"
    type: {
      type: String,
      enum: Object.values(TechAttributeTypes),
      required: true,
    },
    values: [attributeValueSchema],
    isRequired: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
  },
  {
    versionKey: false,
    _id: false,
  }
);

const variantCombinationSchema = new Schema(
  {
    attributeName: { type: String, required: true },
    attributeType: {
      type: String,
      enum: Object.values(TechAttributeTypes),
      required: true,
    },
    attributeValue: { type: String, required: true },
    attributeLabel: { type: String, required: true },
  },
  {
    versionKey: false,
    _id: false,
  }
);

const variantSchema = new Schema<IVariant>(
  {
    sku: { type: String, required: true, unique: true },
    attributeCombination: [variantCombinationSchema],
    // Allow number or string (e.g., "TBA")
    finalPrice: { type: Schema.Types.Mixed, required: true },
    discountPercentage: { type: Number, min: 0, max: 100 },
    discountedPrice: { type: Number, min: 0 },
    stock: { type: Number, required: true, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  {
    versionKey: false,
    _id: false,
  }
);

const specificationSchema = new Schema<Specification>(
  {
    key: { type: String, required: true },
    value: { type: String, required: true },
  },
  {
    versionKey: false,
    _id: false,
  }
);

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    subCategory: {
      type: Schema.Types.ObjectId,
      ref: "Subcategory",
      required: true,
    },
    subSubCategory: { type: Schema.Types.ObjectId, ref: "SubSubCategory" },
    // Optional: additional category/subcategory associations
    categoryAssignments: [
      new Schema(
        {
          category: {
            type: Schema.Types.ObjectId,
            ref: "Category",
            required: true,
          },
          subCategory: {
            type: Schema.Types.ObjectId,
            ref: "Subcategory",
            required: true,
          },
          subSubCategory: {
            type: Schema.Types.ObjectId,
            ref: "SubSubCategory",
          },
        },
        { _id: false, versionKey: false }
      ),
    ],
    searchTags: [{ type: String, trim: true }],
    brand: { type: Schema.Types.ObjectId, ref: "Brand" },
    description: { type: Schema.Types.Mixed },
    attributes: [productAttributeSchema],
    variants: [variantSchema],
    specifications: [specificationSchema],
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    isFeatured: { type: Boolean, default: false },
    // Product-level gallery images
    images: [{ type: String }],
    // Description images for product description section (multiple images)
    descriptionImages: [{ type: String }],
    // Video link for product video
    video: { type: String },
    // Optional simple pricing without variants/attributes (allow string like "TBA")
    price: { type: Schema.Types.Mixed },
    stock: { type: Number },
    // Optional simple discount fields
    discountPercentage: { type: Number, min: 0, max: 100 },
    discountedPrice: { type: Number, min: 0 },
    isFreeDelivery: { type: Boolean, default: false },
    isTrending: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isBrandProduct: { type: Boolean, default: false },
    isWarrantyAvailable: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// ============================================
// PERFORMANCE-OPTIMIZED INDEXES
// ============================================
// These indexes are critical for query performance and MUST remain active.
// Removing them will cause 10-50× slower queries and database CPU spikes.

// Category filtering indexes (most common queries)
// Compound indexes with status for filtering active products efficiently
productSchema.index({ category: 1, status: 1, createdAt: -1 });
productSchema.index({ category: 1, subCategory: 1, status: 1, createdAt: -1 });
productSchema.index({ category: 1, subCategory: 1, subSubCategory: 1, status: 1, createdAt: -1 });

// CategoryAssignments indexes (for products in multiple categories)
productSchema.index({ "categoryAssignments.category": 1, status: 1, createdAt: -1 });
productSchema.index({ "categoryAssignments.category": 1, "categoryAssignments.subCategory": 1, status: 1, createdAt: -1 });
productSchema.index({ "categoryAssignments.category": 1, "categoryAssignments.subCategory": 1, "categoryAssignments.subSubCategory": 1, status: 1 });

// Brand filtering
productSchema.index({ brand: 1, status: 1, createdAt: -1 });

// Featured/Trending/New Arrivals/Brand Products (homepage queries)
productSchema.index({ isFeatured: 1, status: 1, createdAt: -1 });
productSchema.index({ isTrending: 1, status: 1, createdAt: -1 });
productSchema.index({ isNewArrival: 1, status: 1, createdAt: -1 });
productSchema.index({ isBrandProduct: 1, status: 1, createdAt: -1 });

// Variant SKU lookup (critical for order creation - prevents full collection scan)
productSchema.index({ "variants.sku": 1 });

// Text search index (for product search functionality)
productSchema.index({ name: "text", searchTags: "text" });

// Slug lookup (already unique, but explicit index for query optimization)
// Note: unique: true on slug field already creates an index, but we keep this for clarity
productSchema.index({ slug: 1 }, { unique: true });

// Status + createdAt for general product listings
productSchema.index({ status: 1, createdAt: -1 });

export const Product = model<IProduct>("Product", productSchema);
