import { Request, Response } from "express";
import { categoryServices } from "./category.service";
import { getConditionalData } from "../../utils/responseHelper";

const createCategory = async (req: Request, res: Response) => {
  try {
    let imageUrl;
    if (req.file && req.file.path) {
      imageUrl = req.file.path;
    }
    const payload = { ...req.body, image: imageUrl };
    const category = await categoryServices.createCategoryService(payload);
    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: getConditionalData(category),
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const getCategories = async (_req: Request, res: Response) => {
  try {
    const categories = await categoryServices.getCategoriesService();
    res.status(200).json({
      success: true,
      message: "Categories fetched successfully",
      data: getConditionalData(categories),
    });
  } catch {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const updateCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    let imageUrl = req.body.image;
    if (req.file && req.file.path) {
      imageUrl = req.file.path;
    }
    const payload = { ...req.body, image: imageUrl };
    const category = await categoryServices.updateCategoryService(id, payload);
    res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: getConditionalData(category),
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const deleteCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const category = await categoryServices.deleteCategoryService(id);
    res.status(200).json({
      success: true,
      message: "Category deleted successfully",
      data: getConditionalData(category),
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("not found") ? 404 : 400;
    res.status(statusCode).json({ success: false, message: errorMessage });
  }
};

export const categoryController = {
  createCategory,
  getCategories,
  updateCategory,
  deleteCategory,
};


