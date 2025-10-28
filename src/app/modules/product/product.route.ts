import { Router } from "express";
import { productController } from "./product.controller";
import { multerUpload } from "../../config/multer.config";
import { zodValidation } from "../../middleware/zodValidate";
import { createProductZodSchema } from "./product.validation";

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

// GET /api/v1/products/featured - Get featured products
productRoutes.get("/featured", productController.getFeaturedProducts);

// GET /api/v1/products/:id - Get single product by ID
productRoutes.get("/:id", productController.getProductById);

// PATCH /api/v1/products/:id - Update product
productRoutes.patch(
  "/:id",
  multerUpload.any(), // Handle any field names for variants
  productController.updateProduct
);

// PATCH /api/v1/products/:id/featured - Toggle featured status
productRoutes.patch("/:id/featured", productController.toggleFeatured);
