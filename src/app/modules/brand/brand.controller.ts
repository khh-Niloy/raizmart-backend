import { Request, Response } from "express";
import { brandServices } from "./brand.service";

const createBrand = async (req: Request, res: Response) => {
  try {
    const brand = await brandServices.createBrandService(req.body);
    res.status(201).json({
      success: true,
      message: "Brand created successfully",
      data: brand,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const getBrands = async (_req: Request, res: Response) => {
  try {
    const brands = await brandServices.getBrandsService();
    res.status(200).json({
      success: true,
      message: "Brands fetched successfully",
      data: brands,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const updateBrand = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const brand = await brandServices.updateBrandService(id, req.body);
    res.status(200).json({
      success: true,
      message: "Brand updated successfully",
      data: brand,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

export const brandController = {
  createBrand,
  getBrands,
  updateBrand,
};
