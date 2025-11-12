import { ICategory } from "./category.interface";
import { Category } from "./category.model";
import { generateSlug } from "../../utils/slug";
import { logger } from "../../utils/logger";

const createCategoryService = async (payload: Partial<ICategory>) => {
  const { name, image } = payload;
  if (!name) {
    throw new Error("name is required");
  }
  const slug = generateSlug(name || "");
  const category = await Category.create({ name, slug, image });
  return category;
};

const getCategoriesService = async () => {
  const categories = await Category.find().populate({
    path: "subcategories",
    populate: {
      path: "subSubcategories",
      model: "SubSubCategory",
    },
  });
  return categories;
};

const updateCategoryService = async (
  id: string,
  payload: Partial<ICategory>
) => {
  const { name } = payload;
  logger.log("payload", payload);
  let slug;
  if (name) {
    slug = generateSlug(name);
    payload.slug = slug;
  }
  const category = await Category.findByIdAndUpdate(id, payload , {
    new: true,
    runValidators: true,
  });

  return category;
};

const deleteCategoryService = async (id: string) => {
  const category = await Category.findByIdAndDelete(id);
  if (!category) {
    throw new Error("Category not found");
  }
  return category;
};

export const categoryServices = {
  createCategoryService,
  getCategoriesService,
  updateCategoryService,
  deleteCategoryService,
};
