import { Router } from "express";
import { blogController } from "./blog.controller";

export const blogRoutes = Router();

blogRoutes.post("/",  blogController.createBlog);
blogRoutes.get("/", blogController.getBlogs);
