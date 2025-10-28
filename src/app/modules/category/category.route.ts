import { Router } from "express";
import { categoryController } from "./category.controller";

export const categoryRoutes = Router();

categoryRoutes.post("/", categoryController.createCategory);
categoryRoutes.get("/", categoryController.getCategories);
categoryRoutes.patch("/:id", categoryController.updateCategory);


