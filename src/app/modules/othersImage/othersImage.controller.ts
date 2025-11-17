import { Request, Response } from "express";
import { othersImageServices } from "./othersImage.service";
import { getConditionalData } from "../../utils/responseHelper";

const createOthersImages = async (req: Request, res: Response) => {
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

    // Create array of others image data
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const othersImageData = files.map((file: any, index: number) => ({
      imageUrl: file.path, // Cloudinary URL
      redirectUrl: redirectUrls[index] || undefined,
    }));

    // Create all others images
    const othersImages = await othersImageServices.createOthersImagesService(othersImageData);
    
    res.status(201).json({
      success: true,
      message: "Others images created successfully",
      data: getConditionalData(othersImages),
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const getAllOthersImages = async (_req: Request, res: Response) => {
  try {
    const othersImages = await othersImageServices.getAllOthersImagesService();
    res.status(200).json({
      success: true,
      message: "Others images fetched successfully",
      data: getConditionalData(othersImages),
    });
  } catch {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const deleteOthersImage = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const othersImage = await othersImageServices.deleteOthersImageService(id);
    
    if (!othersImage) {
      return res.status(404).json({
        success: false,
        message: "Others image not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Others image deleted successfully",
      data: othersImage,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const updateOthersImage = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const file = (req as any).file;
    const payload = { ...req.body };

    if (file && file.path) {
      payload.imageUrl = file.path;
    }

    const updatedOthersImage = await othersImageServices.updateOthersImageService(id, payload);

    if (!updatedOthersImage) {
      return res.status(404).json({
        success: false,
        message: "Others image not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Others image updated successfully",
      data: getConditionalData(updatedOthersImage),
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

export const othersImageController = {
  createOthersImages,
  getAllOthersImages,
  deleteOthersImage,
  updateOthersImage,
};
