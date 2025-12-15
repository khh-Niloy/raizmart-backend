import { Request, Response } from "express";
import { blogServices } from "./blog.service";
import { getConditionalData } from "../../utils/responseHelper";

const createBlog = async (req: Request, res: Response) => {
  try {
    // Handle file upload - accept both "thumbnail" and "image" fieldnames from frontend
    // When using multerUpload.any(), files are in req.files array
    let imageUrl: string | undefined;
    const files = req.files as Express.Multer.File[] | undefined;
    if (files && files.length > 0) {
      // Find the thumbnail/image file (accept both fieldnames for compatibility)
      const thumbnailFile = files.find(
        (file) => file.fieldname === "thumbnail" || file.fieldname === "image"
      );
      if (thumbnailFile && thumbnailFile.path) {
        imageUrl = thumbnailFile.path;
      }
    }

    // Map frontend field names to backend field names
    // Frontend sends: title, content, thumbnail, tags (as JSON string)
    // Backend expects: blogTitle, blogContent, image, tags (as array)
    const payload = {
      blogTitle: req.body.title,
      blogContent: req.body.content, // Already parsed by zod validation
      image: imageUrl,
      category: req.body.category,
      tags: req.body.tags, // Already parsed and transformed by zod validation
      status: req.body.status || "active",
    };

    if (!imageUrl) {
      return res.status(400).json({ 
        success: false, 
        message: "Thumbnail image is required" 
      });
    }

    const blog = await blogServices.createBlogService(payload);
    res.status(201).json({
      success: true,
      message: "Blog created successfully",
      data: getConditionalData(blog),
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const getBlogs = async (req: Request, res: Response) => {
  try {
    const data = await blogServices.getBlogsService({
      page: req.query.page as string | undefined,
      limit: req.query.limit as string | undefined,
      sort: req.query.sort as string | undefined,
      status: req.query.status as string | undefined,
    });
    const responseData = {
      ...data,
      items: getConditionalData(data.items) as typeof data.items | null,
    };
    res.status(200).json({
      success: true,
      message: "Blogs fetched successfully",
      ...responseData,
    });
  } catch {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getBlogById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const blog = await blogServices.getBlogByIdService(id);
    res.status(200).json({
      success: true,
      message: "Blog fetched successfully",
      data: getConditionalData(blog),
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

const updateBlog = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Handle file upload - accept both "thumbnail" and "image" fieldnames from frontend
    // If new thumbnail/image is uploaded, use it; otherwise keep existing or allow passing image URL
    let imageUrl: string | undefined = req.body.image; // Allow passing existing imageUrl in body
    
    // When using multerUpload.any(), files are in req.files array
    const files = req.files as Express.Multer.File[] | undefined;
    if (files && files.length > 0) {
      // Find the thumbnail/image file (accept both fieldnames for compatibility)
      const thumbnailFile = files.find(
        (file) => file.fieldname === "thumbnail" || file.fieldname === "image"
      );
      // If new thumbnail/image file is uploaded, use the uploaded file path (takes priority)
      if (thumbnailFile && thumbnailFile.path) {
        imageUrl = thumbnailFile.path;
      }
    }

    // Build update payload - map frontend field names to backend field names
    // Frontend sends: title, content, thumbnail (file), tags (as JSON string)
    // Backend expects: blogTitle, blogContent, image, tags (as array)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const payload: Partial<any> = {};

    // Map title to blogTitle
    if (req.body.title !== undefined) {
      payload.blogTitle = req.body.title;
    }

    // Map category
    if (req.body.category !== undefined) {
      payload.category = req.body.category;
    }

    // Map tags (already parsed and transformed by zod validation)
    if (req.body.tags !== undefined) {
      payload.tags = req.body.tags;
    }

    // Map image (from thumbnail file upload or existing image URL)
    if (imageUrl !== undefined && imageUrl.trim() !== "") {
      payload.image = imageUrl;
    }

    // Map content to blogContent (already parsed by zod validation)
    if (req.body.content !== undefined) {
      payload.blogContent = req.body.content;
    }

    // Map status
    if (req.body.status !== undefined) {
      payload.status = req.body.status;
    }

    // Update the blog
    const updatedBlog = await blogServices.updateBlogService(id, payload);

    res.status(200).json({
      success: true,
      message: "Blog updated successfully",
      data: getConditionalData(updatedBlog),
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

const deleteBlog = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const blog = await blogServices.deleteBlogService(id);
    res.status(200).json({
      success: true,
      message: "Blog deleted successfully",
      data: getConditionalData(blog),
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

export const blogController = {
  createBlog,
  getBlogs,
  getBlogById,
  updateBlog,
  deleteBlog,
};
