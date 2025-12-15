import { Router } from "express";
import { productController } from "./product.controller";
import { multerUpload } from "../../config/multer.config";
import { zodValidation } from "../../middleware/zodValidate";
import { createProductZodSchema, updateProductZodSchema } from "./product.validation";
import { roleBasedProtection } from "../../middleware/roleBasedProtection";
import { Role } from "../user/user.interface";

export const productRoutes = Router();

// POST /api/v1/products - Create product
productRoutes.post(
  "/",
  multerUpload.any(), // Handle any field names for variants
  zodValidation(createProductZodSchema),
  productController.createProduct
);

// GET /api/v1/products - Get all products
productRoutes.get("/", productController.getProducts);

// GET /api/v1/products/new-arrivals - Get products from last 7 days
productRoutes.get("/new-arrivals", productController.getNewArrivals);

// GET /api/v1/products/by-slugs - Get products by category/subcategory/subSubCategory slugs (paginated)
productRoutes.get("/by-slugs", productController.getProductsBySlugs);

// GET /api/v1/products/by-slug - Get single product by product slug
productRoutes.get("/by-slug", productController.getProductBySlug);

// GET /api/v1/products/search - Search products by name/tags (regex, paginated)
productRoutes.get("/search", productController.searchProducts);

// GET /api/v1/products/featured - Get featured products
productRoutes.get("/featured", productController.getFeaturedProducts);

// GET /api/v1/products/trend - Get trending products (isTrending: true)
productRoutes.get("/trend", productController.getTrendingProducts);

// GET /api/v1/products/brands - Get brand products (isBrandProduct: true)
productRoutes.get("/brands", productController.getBrandProducts);

// GET /api/v1/products/stock - Get stock for all products
productRoutes.get("/stock", productController.getAllProductsStock);

// GET /api/v1/products/order-summary - Aggregate product order summary
productRoutes.get("/order-summary", productController.getProductOrderSummary);

// GET /api/v1/products/:id - Get single product by ID
productRoutes.get("/:id", productController.getProductById);

// PATCH /api/v1/products/:id - Update product
productRoutes.patch(
  "/:id",
  multerUpload.any(), // Handle any field names for variants
  zodValidation(updateProductZodSchema), // Validate update data
  productController.updateProduct
);

// PATCH /api/v1/products/:id/featured - Toggle featured status
productRoutes.patch("/:id/featured", productController.toggleFeatured);

// PATCH /api/v1/products/:id/free-delivery - Toggle/set free delivery
productRoutes.patch("/:id/free-delivery", productController.toggleFreeDelivery);

// PATCH /api/v1/products/:id/trends - Toggle/set trending
productRoutes.patch("/:id/trends", productController.toggleTrending);

// PATCH /api/v1/products/:id/new-arrival - Toggle/set new arrival
productRoutes.patch("/:id/new-arrival", productController.toggleNewArrival);

// PATCH /api/v1/products/:id/brand-product - Toggle/set brand product
productRoutes.patch("/:id/brand-product", productController.toggleBrandProduct);

// DELETE /api/v1/products/:id - Soft delete (set status to inactive)
productRoutes.delete("/:id", productController.deleteProduct);
