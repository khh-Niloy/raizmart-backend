import { NextFunction, Request, Response } from "express";
import { ZodObject } from "zod";
export const zodValidation =
  (zodSchema: ZodObject<any>) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Handle FormData parsing for product creation
      if (req.body && typeof req.body === 'object') {
        // No need to parse JSON here since schemas handle it
      }
      
      req.body = await zodSchema.parseAsync(req.body)
      next();
    } catch (error) {
      console.error('Zod validation error:', error);
      next(error);
    }
  };