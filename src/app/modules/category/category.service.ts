import { ICategory } from "./category.interface";
import { Category } from "./category.model";
import { Subcategory } from "../subcategory/subcategory.model";
import { SubSubCategory } from "../subSubCategory/subSubCategory.model";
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
  // Fetch categories first
  const categoriesRaw = await Category.find().lean();

  // Collect all subcategory IDs
  const subcategoryIds = new Set<string>();
  categoriesRaw.forEach((cat: any) => {
    if (cat.subcategories && Array.isArray(cat.subcategories)) {
      cat.subcategories.forEach((subId: any) => {
        subcategoryIds.add(String(subId));
      });
    }
  });

  // Batch fetch all subcategories
  const subcategories = subcategoryIds.size > 0
    ? await Subcategory.find({ _id: { $in: Array.from(subcategoryIds) } }).lean()
    : [];

  // Collect all sub-subcategory IDs
  const subSubCategoryIds = new Set<string>();
  subcategories.forEach((sub: any) => {
    if (sub.subSubcategories && Array.isArray(sub.subSubcategories)) {
      sub.subSubcategories.forEach((subSubId: any) => {
        subSubCategoryIds.add(String(subSubId));
      });
    }
  });

  // Batch fetch all sub-subcategories
  const subSubCategories = subSubCategoryIds.size > 0
    ? await SubSubCategory.find({ _id: { $in: Array.from(subSubCategoryIds) } }).lean()
    : [];

  // Create lookup maps
  const subcategoryMap = new Map(subcategories.map((s: any) => [String(s._id), s]));
  const subSubCategoryMap = new Map(subSubCategories.map((s: any) => [String(s._id), s]));

  // Map relations in memory (fixes N+1 query problem)
  const categories = categoriesRaw.map((cat: any) => ({
    ...cat,
    subcategories: (cat.subcategories || []).map((subId: any) => {
      const sub = subcategoryMap.get(String(subId));
      if (!sub) return subId;
      return {
        ...sub,
        subSubcategories: (sub.subSubcategories || []).map((subSubId: any) => {
          return subSubCategoryMap.get(String(subSubId)) || subSubId;
        }),
      };
    }),
  }));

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

const toggleFeaturedService = async (id: string, isFeatured: boolean) => {
  const category = await Category.findByIdAndUpdate(
    id,
    { isFeatured },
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
  deleteCategoryService,
  toggleFeaturedService,
};
