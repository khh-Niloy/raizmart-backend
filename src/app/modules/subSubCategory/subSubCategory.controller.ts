import { Request, Response } from "express";
import { subSubCategoryServices } from "./subSubCategory.service";

const createSubSubCategory = async (req: Request, res: Response) => {
  try {
    const subSubCategory = await subSubCategoryServices.createSubSubCategoryService(req.body);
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
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const updateSubSubCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const subSubCategory = await subSubCategoryServices.updateSubSubCategoryService(id, req.body);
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
};
