import { Router } from "express";
import { blogController } from "./blog.controller";
import { zodValidation } from "../../middleware/zodValidate";
import { createBlogZodSchema, updateBlogZodSchema } from "./blog.validation";
import { multerUpload } from "../../config/multer.config";

export const blogRoutes = Router();

// POST /api/v1/blogs - Create blog with FormData (includes thumbnail file)
blogRoutes.post(
  "/",
  multerUpload.any(), // Handle any field names (title, category, content, tags, thumbnail)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  zodValidation(createBlogZodSchema as any),
  blogController.createBlog
);

// GET /api/v1/blogs - Get all blogs
blogRoutes.get("/", blogController.getBlogs);

// GET /api/v1/blogs/:id - Get single blog by ID
blogRoutes.get("/:id", blogController.getBlogById);

// PATCH /api/v1/blogs/:id - Update blog with FormData (optional thumbnail file)
blogRoutes.patch(
  "/:id",
  multerUpload.any(), // Handle any field names (title, category, content, tags, thumbnail)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  zodValidation(updateBlogZodSchema as any),
  blogController.updateBlog
);

// DELETE /api/v1/blogs/:id - Delete blog
blogRoutes.delete("/:id", blogController.deleteBlog);
