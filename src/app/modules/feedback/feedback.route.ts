import { Router } from "express";
import { zodValidation } from "../../middleware/zodValidate";
import { createFeedbackZodSchema } from "./feedback.validation";
import { feedbackController } from "./feedback.controller";

export const feedbackRoutes = Router();

feedbackRoutes.post(
  "/create-feedback",
  zodValidation(createFeedbackZodSchema),
  feedbackController.createFeedback
);
