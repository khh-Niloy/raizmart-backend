import { Request, Response } from "express";
import { subcategoryServices } from "./subcategory.service";
import { multerUpload } from '../../config/multer.config';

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
      data: subcategory,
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
      data: subcategories,
    });
  } catch (error) {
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
    console.log("payload", payload);
    const subcategory = await subcategoryServices.updateSubcategoryService(id, payload);
    res.status(200).json({
      success: true,
      message: "Subcategory updated successfully",
      data: subcategory,
    });
  } catch (error) {
    console.log("error", error);
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

export const subcategoryController = {
  createSubcategory,
  getSubcategories,
  updateSubcategory,
};


