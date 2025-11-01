import { Router } from "express";
import { blogCategoryController } from "./blogCategory.controller";
import { zodValidation } from "../../middleware/zodValidate";
import { createBlogCategoryZodSchema, updateBlogCategoryZodSchema } from "./blogCategory.validation";

export const blogCategoryRoutes = Router();

blogCategoryRoutes.post("/", zodValidation(createBlogCategoryZodSchema as any), blogCategoryController.createBlogCategory);
blogCategoryRoutes.get("/", blogCategoryController.getBlogCategories);
blogCategoryRoutes.get("/:id", blogCategoryController.getBlogCategoryById);
blogCategoryRoutes.patch("/:id", zodValidation(updateBlogCategoryZodSchema as any), blogCategoryController.updateBlogCategory);
