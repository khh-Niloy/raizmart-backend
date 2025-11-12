import { Router } from "express";
import { blogCategoryController } from "./blogCategory.controller";
import { zodValidation } from "../../middleware/zodValidate";
import { createBlogCategoryZodSchema, updateBlogCategoryZodSchema } from "./blogCategory.validation";

export const blogCategoryRoutes = Router();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
blogCategoryRoutes.post("/", zodValidation(createBlogCategoryZodSchema as any), blogCategoryController.createBlogCategory);
blogCategoryRoutes.get("/", blogCategoryController.getBlogCategories);
blogCategoryRoutes.get("/:id", blogCategoryController.getBlogCategoryById);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
blogCategoryRoutes.patch("/:id", zodValidation(updateBlogCategoryZodSchema as any), blogCategoryController.updateBlogCategory);
blogCategoryRoutes.delete("/:id", blogCategoryController.deleteBlogCategory);
