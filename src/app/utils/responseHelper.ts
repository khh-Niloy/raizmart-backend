import { envVars } from "../config/env";

/**
 * Returns data only in development mode, otherwise returns null
 * @param data - The data to conditionally return
 * @returns data if NODE_ENV is "development", otherwise null
 */
export const getConditionalData = <T>(data: T): T | null => {
  return envVars.NODE_ENV === "development" ? data : null;
};

/**
 * Helper function to create a response object with conditional data
 * @param success - Whether the operation was successful
 * @param message - Response message
 * @param data - Data to include (only shown in development)
 * @returns Response object with conditional data
 */
export const createResponse = <T>(
  success: boolean,
  message: string,
  data?: T
) => {
  return {
    success,
    message,
    ...(data !== undefined && { data: getConditionalData(data) }),
  };
};

