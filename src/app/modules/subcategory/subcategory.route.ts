import { Router } from "express";
import { subcategoryController } from "./subcategory.controller";
import { multerUpload } from "../../config/multer.config";
import {
  createSubcategoryZodSchema,
  updateSubcategoryZodSchema,
} from "./subcategory.validation";
import { zodValidation } from "../../middleware/zodValidate";

export const subcategoryRoutes = Router();

subcategoryRoutes.post(
  "/",
  multerUpload.single("image"),
  zodValidation(createSubcategoryZodSchema),
  subcategoryController.createSubcategory
);
subcategoryRoutes.get("/", subcategoryController.getSubcategories);
subcategoryRoutes.patch(
  "/:id",
  multerUpload.single("image"),
  zodValidation(updateSubcategoryZodSchema),
  subcategoryController.updateSubcategory
);
subcategoryRoutes.delete("/:id", subcategoryController.deleteSubcategory);
subcategoryRoutes.patch("/:id/featured", subcategoryController.toggleFeatured);
