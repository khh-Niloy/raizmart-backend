import { Router } from "express";
import { brandController } from "./brand.controller";

export const brandRoutes = Router();

brandRoutes.post("/", brandController.createBrand);
brandRoutes.get("/:brandName", brandController.getBrands);
brandRoutes.patch("/:id", brandController.updateBrand);
