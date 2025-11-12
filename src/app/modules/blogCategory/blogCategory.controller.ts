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
  } catch {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getBlogCategoryById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const blogCategory = await blogCategoryServices.getBlogCategoryByIdService(id);
    res.status(200).json({
      success: true,
      message: "Blog category fetched successfully",
      data: blogCategory,
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("not found") ? 404 : 500;
    res.status(statusCode).json({
      success: false,
      message: errorMessage,
    });
  }
};

const updateBlogCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Build update payload - only include fields that are provided
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const payload: Partial<any> = {};

    if (req.body.name !== undefined) {
      payload.name = req.body.name;
    }

    // Update the blog category
    const updatedBlogCategory = await blogCategoryServices.updateBlogCategoryService(id, payload);

    res.status(200).json({
      success: true,
      message: "Blog category updated successfully",
      data: updatedBlogCategory,
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("not found") ? 404 : 400;
    res.status(statusCode).json({
      success: false,
      message: errorMessage,
    });
  }
};

const deleteBlogCategory = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const blogCategory = await blogCategoryServices.deleteBlogCategoryService(id);
    res.status(200).json({
      success: true,
      message: "Blog category deleted successfully",
      data: blogCategory,
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("not found") ? 404 : 400;
    res.status(statusCode).json({
      success: false,
      message: errorMessage,
    });
  }
};

export const blogCategoryController = {
  createBlogCategory,
  getBlogCategories,
  getBlogCategoryById,
  updateBlogCategory,
  deleteBlogCategory,
};
