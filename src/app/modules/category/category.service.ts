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

const updateCategoryService = async (id: string, payload: Partial<ICategory>) => {
  const { name } = payload;
  if (!name) {
    throw new Error("name is required");
  }
  const slug = generateSlug(name);
  const category = await Category.findByIdAndUpdate(
    id,
    { name, slug },
    { new: true, runValidators: true }
  );
  if (!category) {
    throw new Error("Category not found");
  }
  return category;
};

export const categoryServices = {
  createCategoryService,
  getCategoriesService,
  updateCategoryService,
};


