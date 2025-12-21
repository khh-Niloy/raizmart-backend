import { ISubcategory } from "./subcategory.interface";
import { Subcategory } from "./subcategory.model";
import { generateSlug } from "../../utils/slug";
import { logger } from "../../utils/logger";

const createSubcategoryService = async (payload: Partial<ISubcategory>) => {
  const { name, category, image } = payload;
  logger.log("payload", payload);
  if (!name || !category) {
    throw new Error("name and category are required");
  }
  const slug = generateSlug(name || "");
  logger.log("slug", slug);
  const subcategory = await Subcategory.create({ name, slug, category, image });
  logger.log("subcategory", subcategory);
  return subcategory;
};

const getSubcategoriesService = async () => {
  const subcategories = await Subcategory.find()
    .populate("category")
    .populate("subSubcategories");
  return subcategories;
};

const updateSubcategoryService = async (id: string, payload: Partial<ISubcategory>) => {
  const { name, category, image } = payload;
  logger.log("payload", payload);
  if (!name || !category) {
    throw new Error("name and category are required");
  }
  const slug = generateSlug(name);
  const subcategory = await Subcategory.findByIdAndUpdate(
    id,
    { name, slug, category, image },
    { new: true, runValidators: true }
  );
  if (!subcategory) {
    throw new Error("Subcategory not found");
  }
  return subcategory;
};

const deleteSubcategoryService = async (id: string) => {
  const subcategory = await Subcategory.findByIdAndDelete(id);
  if (!subcategory) {
    throw new Error("Subcategory not found");
  }
  return subcategory;
};

export const subcategoryServices = {
  createSubcategoryService,
  getSubcategoriesService,
  updateSubcategoryService,
  deleteSubcategoryService,
  toggleFeaturedService: async (id: string, isFeatured: boolean) => {
    const subcategory = await Subcategory.findByIdAndUpdate(
      id,
      { isFeatured },
      { new: true, runValidators: true }
    );
    if (!subcategory) {
      throw new Error("Subcategory not found");
    }
    return subcategory;
  },
};


