import { Router } from "express";
import { offerController } from "./offer.controller";
import { multerUpload } from "../../config/multer.config";
import { zodValidation } from "../../middleware/zodValidate";
import { createOffersZodSchema, updateOfferZodSchema } from "./offer.validation";

export const offerRoutes = Router();

// Accept multiple images under field name "images" and a JSON array `urlLinks`
offerRoutes.post("/", multerUpload.array("images", 10), zodValidation(createOffersZodSchema), offerController.createOffers);
offerRoutes.get("/", offerController.getAllOffers);
// GET /api/v1/offers/:id - Get single offer by ID
offerRoutes.get("/:id", offerController.getOfferById);
// PATCH /api/v1/offers/:id - Update single offer (all fields optional)
offerRoutes.patch("/:id", multerUpload.single("image"), zodValidation(updateOfferZodSchema), offerController.updateOffer);


