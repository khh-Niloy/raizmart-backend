import { NextFunction, Request, Response } from "express";
import { ZodObject } from "zod";
export const zodValidation =
  (zodSchema: ZodObject<any>) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Handle FormData parsing for product creation
      if (req.body && typeof req.body === 'object') {
        // Handle specifications JSON parsing
        if (req.body.specifications && typeof req.body.specifications === 'string') {
          try {
            req.body.specifications = JSON.parse(req.body.specifications);
          } catch (e) {
            req.body.specifications = [];
          }
        }
      }
      
      req.body = await zodSchema.parseAsync(req.body)
      next();
    } catch (error) {
      console.error('Zod validation error:', error);
      next(error);
    }
  };