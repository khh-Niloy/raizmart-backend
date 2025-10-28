import { IFeaturedItem } from "./featuredItem.interface";
import { FeaturedItem } from "./featuredItem.model";

const createFeaturedItemService = async (payload: Partial<IFeaturedItem>) => {
  const { name, path } = payload;
  if (!name || !path) {
    throw new Error("name and path are required");
  }
  
  const featuredItem = await FeaturedItem.create({ name, path });
  return featuredItem;
};

const getFeaturedItemsService = async () => {
  const featuredItems = await FeaturedItem.find();
  return featuredItems;
};

const updateFeaturedItemService = async (id: string, payload: Partial<IFeaturedItem>) => {
  const featuredItem = await FeaturedItem.findByIdAndUpdate(
    id,
    payload,
    { new: true, runValidators: true }
  );
  
  if (!featuredItem) {
    throw new Error("Featured item not found");
  }
  
  return featuredItem;
};

const deleteFeaturedItemService = async (id: string) => {
  const featuredItem = await FeaturedItem.findByIdAndDelete(id);
  
  if (!featuredItem) {
    throw new Error("Featured item not found");
  }
  
  return featuredItem;
};

export const featuredItemServices = {
  createFeaturedItemService,
  getFeaturedItemsService,
  updateFeaturedItemService,
  deleteFeaturedItemService,
};
