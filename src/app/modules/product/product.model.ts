import { model, Schema } from "mongoose";
import { IProduct, IVariant, Specification } from "./product.interface";

const variantSchema = new Schema<IVariant>(
  {
    sku: { type: String, required: true, unique: true },
    price: { type: Number, required: true },
    stock: { type: Number, required: true },
    image: { type: String, required: true },
    colorName: { type: String, required: true },
    colorCode: { type: String, required: true },
    storage: { type: String },
    region: { type: String },
    type: { type: String },
    network: { type: String },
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
    subCategory: { type: Schema.Types.ObjectId, ref: "Subcategory", required: true },
    searchTags: [{ type: String, trim: true }],
    brand: { type: Schema.Types.ObjectId, ref: "Brand" },
    description: { type: Schema.Types.Mixed },
    variants: [variantSchema],
    specifications: [specificationSchema],
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const Product = model<IProduct>("Product", productSchema);
