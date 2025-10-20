import { Router } from "express";
import { subcategoryController } from "./subcategory.controller";

export const subcategoryRoutes = Router();

subcategoryRoutes.post("/", subcategoryController.createSubcategory);
subcategoryRoutes.get("/", subcategoryController.getSubcategories);


