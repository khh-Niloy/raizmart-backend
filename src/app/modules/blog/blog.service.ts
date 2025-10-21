import { IBlog } from "./blog.interface";
import { Blog } from "./blog.model";
import { generateUniqueSlug } from "../../utils/slug";

const createBlogService = async (payload: Partial<IBlog>) => {
  const { blogTitle, category, tags, image, blogContent } = payload;
  if (!blogTitle || !category || !image || !blogContent) {
    throw new Error("blogTitle, category, image, and blogContent are required");
  }
  
  const slug = await generateUniqueSlug(blogTitle, async (s) => !!(await Blog.findOne({ slug: s })));
  const blog = await Blog.create({ 
    blogTitle, 
    category, 
    tags: tags || [], 
    image, 
    blogContent,
    slug 
  });
  return blog;
};

const getBlogsService = async () => {
  const blogs = await Blog.find().populate("category").sort({ createdAt: -1 });
  return blogs;
};

export const blogServices = {
  createBlogService,
  getBlogsService,
};
