import { Router } from "express";
import { othersImageController } from "./othersImage.controller";
import { multerUpload } from "../../config/multer.config";

export const othersImageRoutes = Router();

othersImageRoutes.post("/", multerUpload.array("images", 2), othersImageController.createOthersImages);
othersImageRoutes.get("/", othersImageController.getAllOthersImages);
othersImageRoutes.delete("/:id", othersImageController.deleteOthersImage);
othersImageRoutes.patch("/:id", multerUpload.single("image"), othersImageController.updateOthersImage);
