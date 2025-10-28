import { Router } from "express";
import { featuredItemController } from "./featuredItem.controller";

const router = Router();

// Featured Items routes
router.post("/", featuredItemController.createFeaturedItem);
router.get("/", featuredItemController.getFeaturedItems);
router.put("/:id", featuredItemController.updateFeaturedItem);
router.delete("/:id", featuredItemController.deleteFeaturedItem);

export const featuredItemRoutes = router;
