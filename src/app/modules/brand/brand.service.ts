import { IBrand } from "./brand.interface";
import { Brand } from "./brand.model";

const createBrandService = async (payload: Partial<IBrand>) => {
  const { name } = payload;
  if (!name) {
    throw new Error("name is required");
  }
  const exists = await Brand.findOne({ name });
  if (exists) {
    throw new Error("Brand with this name already exists");
  }
  const brand = await Brand.create({ name });
  return brand;
};

const getBrandsService = async () => {
  const brands = await Brand.find().sort({ name: 1 });
  return brands;
};

export const brandServices = {
  createBrandService,
  getBrandsService,
};
