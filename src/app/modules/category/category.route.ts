import { Router } from "express";
import { categoryController } from "./category.controller";
import { multerUpload } from "../../config/multer.config";
import { zodValidation } from "../../middleware/zodValidate";
import { createCategoryZodSchema, updateCategoryZodSchema } from "./category.validation";

export const categoryRoutes = Router();

categoryRoutes.post(
  "/",
  multerUpload.single("image"),
  zodValidation(createCategoryZodSchema),
  categoryController.createCategory
);
categoryRoutes.get("/", categoryController.getCategories);
categoryRoutes.patch(
  "/:id",
  multerUpload.single("image"),
  zodValidation(updateCategoryZodSchema),
  categoryController.updateCategory
);
categoryRoutes.delete("/:id", categoryController.deleteCategory);
categoryRoutes.patch("/:id/featured", categoryController.toggleFeatured);
