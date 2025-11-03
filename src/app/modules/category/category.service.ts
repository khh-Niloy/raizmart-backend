import { ICategory } from "./category.interface";
import { Category } from "./category.model";
import { generateSlug } from "../../utils/slug";
import { Types } from "mongoose";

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
  const { name, image } = payload;
  console.log("payload", payload);
  // const typeMongooseId = new Types.ObjectId(id);
  // console.log(typeMongooseId);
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

export const categoryServices = {
  createCategoryService,
  getCategoriesService,
  updateCategoryService,
};
