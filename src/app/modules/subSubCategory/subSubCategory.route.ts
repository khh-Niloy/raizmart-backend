import { Router } from "express";
import { subSubCategoryController } from "./subSubCategory.controller";
import { multerUpload } from "../../config/multer.config";
import { zodValidation } from "../../middleware/zodValidate";
import { createSubSubCategoryZodSchema, updateSubSubCategoryZodSchema } from "./subSubCategory.validation";

export const subSubCategoryRoutes = Router();

subSubCategoryRoutes.post("/", multerUpload.single('image'), zodValidation(createSubSubCategoryZodSchema), subSubCategoryController.createSubSubCategory);
subSubCategoryRoutes.get("/", subSubCategoryController.getSubSubCategories);
subSubCategoryRoutes.patch("/:id", multerUpload.single('image'), zodValidation(updateSubSubCategoryZodSchema), subSubCategoryController.updateSubSubCategory);
subSubCategoryRoutes.delete("/:id", subSubCategoryController.deleteSubSubCategory);
subSubCategoryRoutes.patch("/:id/featured", subSubCategoryController.toggleFeatured);
