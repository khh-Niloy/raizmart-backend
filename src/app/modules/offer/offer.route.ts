import { Router } from "express";
import { offerController } from "./offer.controller";
import { multerUpload } from "../../config/multer.config";

export const offerRoutes = Router();

// Accept multiple images under field name "images" and a JSON array `urlLinks`
offerRoutes.post("/", multerUpload.array("images", 10), offerController.createOffers);
offerRoutes.get("/", offerController.getAllOffers);


