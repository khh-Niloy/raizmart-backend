import { Request, Response } from "express";
import { brandServices } from "./brand.service";
import { multerUpload } from '../../config/multer.config';

const createBrand = async (req: Request, res: Response) => {
  try {
    let imageUrl;
    if (req.file && req.file.path) {
      imageUrl = req.file.path;
    }
    const payload = { ...req.body, image: imageUrl };
    const brand = await brandServices.createBrandService(payload);
    res.status(201).json({
      success: true,
      message: "Brand created successfully",
      data: brand,
    });
  } catch (error) {
    console.log("error", error);
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const getBrands = async (req: Request, res: Response) => {
  try {
    const { brandName } = req.params;
    const data = await brandServices.getBrandsService(brandName, {
      page: req.query.page as string | undefined,
      limit: req.query.limit as string | undefined,
      sort: req.query.sort as string | undefined,
    });
    res.status(200).json({ success: true, message: "Products fetched", ...data });
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const updateBrand = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    let imageUrl = req.body.image;
    if (req.file && req.file.path) {
      imageUrl = req.file.path;
    }
    const payload = { ...req.body, image: imageUrl };
    const brand = await brandServices.updateBrandService(id, payload);
    res.status(200).json({
      success: true,
      message: "Brand updated successfully",
      data: brand,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const getAllBrands = async (_req: Request, res: Response) => {
  try {
    const brands = await brandServices.getAllBrandsService();
    res.status(200).json({ success: true, data: brands });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch brands" });
  }
};

export const brandController = {
  createBrand,
  getBrands,
  updateBrand,
  getAllBrands
};
