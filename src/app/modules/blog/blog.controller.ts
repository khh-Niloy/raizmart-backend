import { Request, Response } from "express";
import { blogServices } from "./blog.service";

const createBlog = async (req: Request, res: Response) => {
  try {
    const blog = await blogServices.createBlogService(req.body);
    res.status(201).json({
      success: true,
      message: "Blog created successfully",
      data: blog,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const getBlogs = async (_req: Request, res: Response) => {
  try {
    const blogs = await blogServices.getBlogsService();
    res.status(200).json({
      success: true,
      message: "Blogs fetched successfully",
      data: blogs,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const blogController = {
  createBlog,
  getBlogs,
};
