import { Request, Response } from "express";
import { feedbackServices } from "./feedback.service";
import { getConditionalData } from "../../utils/responseHelper";

const createFeedback = async (req: Request, res: Response) => {
  try {
    const result = await feedbackServices.createFeedbackService(req.body);
    res.status(200).json({
      success: true,
      message: "Feedback submitted successfully",
      data: getConditionalData(result),
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("failed") || errorMessage.includes("Submission")
      ? 500
      : 400;
    res.status(statusCode).json({
      success: false,
      message: errorMessage,
    });
  }
};

export const feedbackController = {
  createFeedback,
};

