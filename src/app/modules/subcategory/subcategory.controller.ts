import { Request, Response } from "express";
import { subcategoryServices } from "./subcategory.service";
import { logger } from "../../utils/logger";
import { getConditionalData } from "../../utils/responseHelper";

const createSubcategory = async (req: Request, res: Response) => {
  try {
    let imageUrl;
    if (req.file && req.file.path) {
      imageUrl = req.file.path;
    }
    const payload = { ...req.body, image: imageUrl };
    const subcategory = await subcategoryServices.createSubcategoryService(payload);
    res.status(201).json({
      success: true,
      message: "Subcategory created successfully",
      data: getConditionalData(subcategory),
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const getSubcategories = async (_req: Request, res: Response) => {
  try {
    const subcategories = await subcategoryServices.getSubcategoriesService();
    res.status(200).json({
      success: true,
      message: "Subcategories fetched successfully",
      data: getConditionalData(subcategories),
    });
  } catch {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const updateSubcategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    let imageUrl = req.body.image;
    if (req.file && req.file.path) {
      imageUrl = req.file.path;
    }
    const payload = { ...req.body, image: imageUrl };
    logger.log("payload", payload);
    const subcategory = await subcategoryServices.updateSubcategoryService(id, payload);
    res.status(200).json({
      success: true,
      message: "Subcategory updated successfully",
      data: getConditionalData(subcategory),
    });
  } catch (error) {
    logger.log("error", error);
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const deleteSubcategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const subcategory = await subcategoryServices.deleteSubcategoryService(id);
    res.status(200).json({
      success: true,
      message: "Subcategory deleted successfully",
      data: getConditionalData(subcategory),
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("not found") ? 404 : 400;
    res.status(statusCode).json({ success: false, message: errorMessage });
  }
};

export const subcategoryController = {
  createSubcategory,
  getSubcategories,
  updateSubcategory,
  deleteSubcategory,
  toggleFeatured: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { isFeatured } = req.body;
      
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (isFeatured === undefined || isFeatured === null) {
        return res.status(400).json({
          success: false,
          message: "isFeatured is required",
        });
      }
  
      const subcategory = await subcategoryServices.toggleFeaturedService(id, isFeatured);
      res.status(200).json({
        success: true,
        message: `Subcategory ${isFeatured ? 'added to' : 'removed from'} featured successfully`,
        data: getConditionalData(subcategory),
      });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to toggle featured status",
      });
    }
  },
};


