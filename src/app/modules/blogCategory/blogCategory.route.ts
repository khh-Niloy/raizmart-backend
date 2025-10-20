import { Router } from "express";
import { blogCategoryController } from "./blogCategory.controller";

export const blogCategoryRoutes = Router();

blogCategoryRoutes.post("/", blogCategoryController.createBlogCategory);
blogCategoryRoutes.get("/", blogCategoryController.getBlogCategories);
