import { Request, Response } from "express";
import { blogCategoryServices } from "./blogCategory.service";

const createBlogCategory = async (req: Request, res: Response) => {
  try {
    const blogCategory = await blogCategoryServices.createBlogCategoryService(req.body);
    res.status(201).json({
      success: true,
      message: "Blog category created successfully",
      data: blogCategory,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const getBlogCategories = async (_req: Request, res: Response) => {
  try {
    const blogCategories = await blogCategoryServices.getBlogCategoriesService();
    res.status(200).json({
      success: true,
      message: "Blog categories fetched successfully",
      data: blogCategories,
    });
  } catch (_error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const blogCategoryController = {
  createBlogCategory,
  getBlogCategories,
};
