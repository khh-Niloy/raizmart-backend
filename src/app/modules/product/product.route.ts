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
