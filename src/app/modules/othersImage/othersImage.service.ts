import { IOthersImage } from "./othersImage.interface";
import { OthersImage } from "./othersImage.model";

const createOthersImageService = async (payload: Partial<IOthersImage>) => {
  const { imageUrl, redirectUrl } = payload;
  
  if (!imageUrl) {
    throw new Error("imageUrl is required");
  }
  
  const othersImage = await OthersImage.create({ 
    imageUrl, 
    redirectUrl: redirectUrl || undefined,
  });
  
  return othersImage;
};

const createOthersImagesService = async (othersImageData: Partial<IOthersImage>[]) => {
  // Validate all others image data
  othersImageData.forEach((othersImage, index) => {
    if (!othersImage.imageUrl) {
      throw new Error(`imageUrl is required for others image ${index + 1}`);
    }
  });
  
  // Create all others images
  const othersImages = await OthersImage.insertMany(othersImageData);
  
  return othersImages;
};

const getAllOthersImagesService = async () => {
  const othersImages = await OthersImage.find().sort({ createdAt: -1 });
  return othersImages;
};

const deleteOthersImageService = async (id: string) => {
  const othersImage = await OthersImage.findByIdAndDelete(id);
  return othersImage;
};

export const othersImageServices = {
  createOthersImageService,
  createOthersImagesService,
  getAllOthersImagesService,
  deleteOthersImageService,
};
