import { ISubSubCategory } from "./subSubCategory.interface";
import { SubSubCategory } from "./subSubCategory.model";
import { generateSlug } from "../../utils/slug";

const createSubSubCategoryService = async (payload: Partial<ISubSubCategory>) => {
  const { name, subcategory, image } = payload;
  if (!name || !subcategory) {
    throw new Error("name and subcategory are required");
  }
  
  // Generate slug from name
  const slug = generateSlug(name || "");
  
  // Ensure slug is not empty
  if (!slug || slug.trim() === '') {
    throw new Error("Failed to generate slug from name");
  }
  
  const subSubCategory = await SubSubCategory.create({ 
    name, 
    slug, 
    subcategory,
    image,
    isActive: payload.isActive ?? true 
  });
  return subSubCategory;
};

const getSubSubCategoriesService = async () => {
  const subSubCategories = await SubSubCategory.find()
    .populate("subcategory")
    .populate({
      path: "subcategory",
      populate: {
        path: "category",
        model: "Category"
      }
    });
  
  // Fix any sub-sub-categories that might have missing slugs
  for (const subSubCategory of subSubCategories) {
    if (!subSubCategory.slug || subSubCategory.slug.trim() === '') {
      const newSlug = generateSlug(subSubCategory.name);
      if (newSlug && newSlug.trim() !== '') {
        await SubSubCategory.findByIdAndUpdate(subSubCategory._id, { slug: newSlug });
        subSubCategory.slug = newSlug;
      }
    }
  }
  
  return subSubCategories;
};

const updateSubSubCategoryService = async (id: string, payload: Partial<ISubSubCategory>) => {
  const subSubCategory = await SubSubCategory.findByIdAndUpdate(
    id,
    payload,
    { new: true, runValidators: true }
  ).populate("subcategory");
  
  if (!subSubCategory) {
    throw new Error("Sub-sub-category not found");
  }
  
  return subSubCategory;
};

const deleteSubSubCategoryService = async (id: string) => {
  const subSubCategory = await SubSubCategory.findByIdAndDelete(id);
  
  if (!subSubCategory) {
    throw new Error("Sub-sub-category not found");
  }
  
  return subSubCategory;
};

export const subSubCategoryServices = {
  createSubSubCategoryService,
  getSubSubCategoriesService,
  updateSubSubCategoryService,
  deleteSubSubCategoryService,
  toggleFeaturedService: async (id: string, isFeatured: boolean) => {
    const subSubCategory = await SubSubCategory.findByIdAndUpdate(
      id,
      { isFeatured },
      { new: true, runValidators: true }
    );
    if (!subSubCategory) {
      throw new Error("Sub-sub-category not found");
    }
    return subSubCategory;
  },
};
