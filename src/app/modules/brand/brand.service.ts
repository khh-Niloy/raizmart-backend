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

const updateBrandService = async (id: string, payload: Partial<IBrand>) => {
  const { name } = payload;
  if (!name) {
    throw new Error("name is required");
  }
  
  // Check if brand exists
  const existingBrand = await Brand.findById(id);
  if (!existingBrand) {
    throw new Error("Brand not found");
  }
  
  // Check if another brand with the same name exists (excluding current brand)
  const duplicateBrand = await Brand.findOne({ 
    name, 
    _id: { $ne: id } 
  });
  if (duplicateBrand) {
    throw new Error("Brand with this name already exists");
  }
  
  const brand = await Brand.findByIdAndUpdate(
    id,
    { name },
    { new: true, runValidators: true }
  );
  return brand;
};

export const brandServices = {
  createBrandService,
  getBrandsService,
  updateBrandService,
};
