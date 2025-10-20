import { ISubcategory } from "./subcategory.interface";
import { Subcategory } from "./subcategory.model";
import { generateUniqueSlug } from "../../utils/slug";

const createSubcategoryService = async (payload: Partial<ISubcategory>) => {
  const { name, category } = payload;
  if (!name || !category) {
    throw new Error("name and category are required");
  }
  const slug = await generateUniqueSlug(name, async (s) => !!(await Subcategory.findOne({ slug: s })));
  const subcategory = await Subcategory.create({ name, slug, category });
  return subcategory;
};

const getSubcategoriesService = async () => {
  const subcategories = await Subcategory.find().populate("category");
  return subcategories;
};

export const subcategoryServices = {
  createSubcategoryService,
  getSubcategoriesService,
};


