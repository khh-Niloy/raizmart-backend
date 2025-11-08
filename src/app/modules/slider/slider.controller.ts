import { Request, Response } from "express";
import { sliderServices } from "./slider.service";
import { getConditionalData } from "../../utils/responseHelper";

const createSliders = async (req: Request, res: Response) => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const files = (req as any).files; // Array of files from multer
    const redirectUrls = req.body.redirectUrls ? JSON.parse(req.body.redirectUrls) : [];
    
    if (!files || files.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: "At least one image is required" 
      });
    }

    // Create array of slider data
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sliderData = files.map((file: any, index: number) => ({
      imageUrl: file.path, // Cloudinary URL
      redirectUrl: redirectUrls[index] || undefined,
    }));

    // Create all sliders
    const sliders = await sliderServices.createSlidersService(sliderData);
    
    res.status(201).json({
      success: true,
      message: "Sliders created successfully",
      data: getConditionalData(sliders),
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const getAllSliders = async (_req: Request, res: Response) => {
  try {
    const sliders = await sliderServices.getAllSlidersService();
    res.status(200).json({
      success: true,
      message: "Sliders fetched successfully",
      data: getConditionalData(sliders),
    });
  } catch {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const deleteSlider = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const slider = await sliderServices.deleteSliderService(id);
    
    if (!slider) {
      return res.status(404).json({
        success: false,
        message: "Slider not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Slider deleted successfully",
      data: slider,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

export const sliderController = {
  createSliders,
  getAllSliders,
  deleteSlider,
};
