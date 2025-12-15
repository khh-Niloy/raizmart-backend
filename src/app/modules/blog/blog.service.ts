import { IBlog } from "./blog.interface";
import { Blog } from "./blog.model";
import { generateUniqueSlug } from "../../utils/slug";
import { parsePagination, buildMeta } from "../../utils/pagination";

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

const getBlogsService = async (query?: { page?: number | string; limit?: number | string; sort?: string; status?: string }) => {
  const { page, limit, skip, sort } = parsePagination(query || {});
  
  // Build filter
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: any = {};
  if (query?.status) {
    filter.status = query.status;
  }

  const [items, total] = await Promise.all([
    Blog.find(filter)
      .populate({ path: "category", select: "name" })
      .select("blogTitle slug image category tags status createdAt")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Blog.countDocuments(filter),
  ]);

  const meta = buildMeta(total, page, limit);
  return { items, meta };
};

const getBlogByIdService = async (id: string) => {
  const blog = await Blog.findById(id).populate("category");
  if (!blog) {
    throw new Error("Blog not found");
  }
  return blog;
};

const updateBlogService = async (id: string, payload: Partial<IBlog>) => {
  // Check if blog exists
  const existingBlog = await Blog.findById(id);
  if (!existingBlog) {
    throw new Error("Blog not found");
  }

  // Build update data object - only include fields that are provided
  const updateData: Partial<IBlog> = {};

  // Handle blogTitle - if updated, regenerate slug
  if (payload.blogTitle !== undefined) {
    updateData.blogTitle = payload.blogTitle;
    // Regenerate slug if title changed
    const slug = await generateUniqueSlug(
      payload.blogTitle,
      async (s) => {
        const existing = await Blog.findOne({ slug: s, _id: { $ne: id } });
        return !!existing;
      }
    );
    updateData.slug = slug;
  }

  // Handle category - only update if provided
  if (payload.category !== undefined) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    updateData.category = payload.category as any;
  }

  // Handle tags - only update if provided
  if (payload.tags !== undefined) {
    updateData.tags = payload.tags;
  }

  // Handle image - only update if provided
  if (payload.image !== undefined) {
    updateData.image = payload.image;
  }

  // Handle blogContent - only update if provided
  if (payload.blogContent !== undefined) {
    updateData.blogContent = payload.blogContent;
  }

  // Handle status - only update if provided
  if (payload.status !== undefined) {
    updateData.status = payload.status;
  }

  // Update the blog
  const updatedBlog = await Blog.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  }).populate("category");

  if (!updatedBlog) {
    throw new Error("Failed to update blog");
  }

  return updatedBlog;
};

const deleteBlogService = async (id: string) => {
  const blog = await Blog.findByIdAndDelete(id);
  if (!blog) {
    throw new Error("Blog not found");
  }
  return blog;
};

export const blogServices = {
  createBlogService,
  getBlogsService,
  getBlogByIdService,
  updateBlogService,
  deleteBlogService,
};
