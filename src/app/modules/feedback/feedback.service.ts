import { envVars } from "../../config/env";
import { logger } from "../../utils/logger";

interface IFeedbackData {
  fullName: string;
  phone: string;
  email: string;
  type: string;
  details: string;
}

const GOOGLE_SCRIPT_URL = envVars.GOOGLE_SCRIPT_URL;

const createFeedbackService = async (data: IFeedbackData) => {
  try {
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    // Try to parse JSON response, otherwise assume success
    let result;
    try {
      result = await response.json();
    } catch {
      result = { ok: response.ok };
    }

    if (!response.ok && !result.ok) {
      throw new Error("Failed to submit feedback to Google Sheets");
    }

    logger.log("Feedback submitted successfully:", result);
    return result;
  } catch (error) {
    logger.error("Error submitting feedback to Google Sheets:", error);
    const errorMessage =
      error && typeof error === "object" && "message" in error && typeof error.message === "string"
        ? error.message
        : "Submission failed";
    throw new Error(errorMessage);
  }
};

export const feedbackServices = {
  createFeedbackService,
};

