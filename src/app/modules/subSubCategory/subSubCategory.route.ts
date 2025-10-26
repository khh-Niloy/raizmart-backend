import { Router } from "express";
import { subSubCategoryController } from "./subSubCategory.controller";

export const subSubCategoryRoutes = Router();

subSubCategoryRoutes.post("/", subSubCategoryController.createSubSubCategory);
subSubCategoryRoutes.get("/", subSubCategoryController.getSubSubCategories);
subSubCategoryRoutes.patch("/:id", subSubCategoryController.updateSubSubCategory);
subSubCategoryRoutes.delete("/:id", subSubCategoryController.deleteSubSubCategory);
