import { ICategory } from "./category.interface";
import { Category } from "./category.model";
import { generateSlug } from "../../utils/slug";

const createCategoryService = async (payload: Partial<ICategory>) => {
  const { name } = payload;
  if (!name) {
    throw new Error("name is required");
  }
  const slug = generateSlug(name || "");
  const category = await Category.create({ name, slug });
  return category;
};

const getCategoriesService = async () => {
  const categories = await Category.find().populate({
    path: "subcategories",
    populate: {
      path: "subSubcategories",
      model: "SubSubCategory"
    }
  });
  return categories;
};

export const categoryServices = {
  createCategoryService,
  getCategoriesService,
};


