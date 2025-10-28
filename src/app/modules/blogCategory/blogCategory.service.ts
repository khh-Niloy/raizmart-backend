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

export const blogCategoryServices = {
  createBlogCategoryService,
  getBlogCategoriesService,
};
