import { IBlogCategory } from "./blogCategory.interface";
import { BlogCategory } from "./blogCategory.model";

const createBlogCategoryService = async (payload: Partial<IBlogCategory>) => {
  const { name } = payload;
  if (!name) {
    throw new Error("name is required");
  }
  const exists = await BlogCategory.findOne({ name });
  if (exists) {
    throw new Error("Blog category with this name already exists");
  }
  const blogCategory = await BlogCategory.create({ name });
  return blogCategory;
};

const getBlogCategoriesService = async () => {
  const blogCategories = await BlogCategory.find().sort({ name: 1 });
  return blogCategories;
};

const getBlogCategoryByIdService = async (id: string) => {
  const blogCategory = await BlogCategory.findById(id);
  if (!blogCategory) {
    throw new Error("Blog category not found");
  }
  return blogCategory;
};

const updateBlogCategoryService = async (id: string, payload: Partial<IBlogCategory>) => {
  // Check if blog category exists
  const existingBlogCategory = await BlogCategory.findById(id);
  if (!existingBlogCategory) {
    throw new Error("Blog category not found");
  }

  // Build update data object - only include fields that are provided
  const updateData: Partial<IBlogCategory> = {};

  // Handle name - only update if provided
  if (payload.name !== undefined) {
    // Check if the new name already exists (excluding the current category)
    const nameExists = await BlogCategory.findOne({
      name: payload.name,
      _id: { $ne: id },
    });
    if (nameExists) {
      throw new Error("Blog category with this name already exists");
    }
    updateData.name = payload.name;
  }

  // Update the blog category
  const updatedBlogCategory = await BlogCategory.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  });

  if (!updatedBlogCategory) {
    throw new Error("Failed to update blog category");
  }

  return updatedBlogCategory;
};

const deleteBlogCategoryService = async (id: string) => {
  const blogCategory = await BlogCategory.findByIdAndDelete(id);
  if (!blogCategory) {
    throw new Error("Blog category not found");
  }
  return blogCategory;
};

export const blogCategoryServices = {
  createBlogCategoryService,
  getBlogCategoriesService,
  getBlogCategoryByIdService,
  updateBlogCategoryService,
  deleteBlogCategoryService,
};
