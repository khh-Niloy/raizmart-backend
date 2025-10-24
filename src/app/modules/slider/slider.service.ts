import { ISlider } from "./slider.interface";
import { Slider } from "./slider.model";

const createSliderService = async (payload: Partial<ISlider>) => {
  const { imageUrl, redirectUrl } = payload;
  
  if (!imageUrl) {
    throw new Error("imageUrl is required");
  }
  
  const slider = await Slider.create({ 
    imageUrl, 
    redirectUrl: redirectUrl || undefined,
  });
  
  return slider;
};

const createSlidersService = async (sliderData: Partial<ISlider>[]) => {
  // Validate all slider data
  sliderData.forEach((slider, index) => {
    if (!slider.imageUrl) {
      throw new Error(`imageUrl is required for slider ${index + 1}`);
    }
  });
  
  // Create all sliders
  const sliders = await Slider.insertMany(sliderData);
  
  return sliders;
};

const getAllSlidersService = async () => {
  const sliders = await Slider.find().sort({ createdAt: -1 });
  return sliders;
};

const deleteSliderService = async (id: string) => {
  const slider = await Slider.findByIdAndDelete(id);
  return slider;
};

export const sliderServices = {
  createSliderService,
  createSlidersService,
  getAllSlidersService,
  deleteSliderService,
};
