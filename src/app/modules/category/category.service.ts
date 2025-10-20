import { ICategory } from "./category.interface";
import { Category } from "./category.model";
import { generateUniqueSlug } from "../../utils/slug";

const createCategoryService = async (payload: Partial<ICategory>) => {
  const { name } = payload;
  if (!name) {
    throw new Error("name is required");
  }
  const slug = await generateUniqueSlug(name, async (s) => !!(await Category.findOne({ slug: s })));
  const category = await Category.create({ name, slug });
  return category;
};

const getCategoriesService = async () => {
  const categories = await Category.find().populate("subcategories");
  return categories;
};

export const categoryServices = {
  createCategoryService,
  getCategoriesService,
};


