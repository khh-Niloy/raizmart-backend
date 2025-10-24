import { Router } from "express";
import { sliderController } from "./slider.controller";
import { multerUpload } from "../../config/multer.config";

export const sliderRoutes = Router();

sliderRoutes.post("/", multerUpload.array("images", 20), sliderController.createSliders);
sliderRoutes.get("/", sliderController.getAllSliders);
sliderRoutes.delete("/:id", sliderController.deleteSlider);
