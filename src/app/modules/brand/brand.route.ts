import { Router } from "express";
import { brandController } from "./brand.controller";
import { multerUpload } from "../../config/multer.config";
import { zodValidation } from "../../middleware/zodValidate";
import { createBrandZodSchema, updateBrandZodSchema } from "./brand.validation";

export const brandRoutes = Router();

brandRoutes.post("/", multerUpload.single('image'), zodValidation(createBrandZodSchema), brandController.createBrand);
brandRoutes.get("/:brandName", brandController.getBrands);
brandRoutes.patch("/:id", multerUpload.single('image'), zodValidation(updateBrandZodSchema), brandController.updateBrand);
brandRoutes.get("/", brandController.getAllBrands);
brandRoutes.delete("/:id", brandController.deleteBrand);
