import { Request, Response } from "express";
import { subSubCategoryServices } from "./subSubCategory.service";

const createSubSubCategory = async (req: Request, res: Response) => {
  try {
    let imageUrl;
    if (req.file && req.file.path) {
      imageUrl = req.file.path;
    }
    const payload = { ...req.body, image: imageUrl };
    const subSubCategory = await subSubCategoryServices.createSubSubCategoryService(payload);
    res.status(201).json({
      success: true,
      message: "Sub-sub-category created successfully",
      data: subSubCategory,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const getSubSubCategories = async (_req: Request, res: Response) => {
  try {
    const subSubCategories = await subSubCategoryServices.getSubSubCategoriesService();
    res.status(200).json({
      success: true,
      message: "Sub-sub-categories fetched successfully",
      data: subSubCategories,
    });
  } catch {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const updateSubSubCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    let imageUrl = req.body.image;
    if (req.file && req.file.path) {
      imageUrl = req.file.path;
    }
    const payload = { ...req.body, image: imageUrl };
    const subSubCategory = await subSubCategoryServices.updateSubSubCategoryService(id, payload);
    res.status(200).json({
      success: true,
      message: "Sub-sub-category updated successfully",
      data: subSubCategory,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const deleteSubSubCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await subSubCategoryServices.deleteSubSubCategoryService(id);
    res.status(200).json({
      success: true,
      message: "Sub-sub-category deleted successfully",
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

export const subSubCategoryController = {
  createSubSubCategory,
  getSubSubCategories,
  updateSubSubCategory,
  deleteSubSubCategory,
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
  
      const subSubCategory = await subSubCategoryServices.toggleFeaturedService(id, isFeatured);
      res.status(200).json({
        success: true,
        message: `Sub-sub-category ${isFeatured ? 'added to' : 'removed from'} featured successfully`,
        data: subSubCategory,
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
