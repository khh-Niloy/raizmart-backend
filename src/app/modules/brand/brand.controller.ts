import { Request, Response } from "express";
import { brandServices } from "./brand.service";
import { logger } from "../../utils/logger";
import { getConditionalData } from "../../utils/responseHelper";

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
      data: getConditionalData(brand),
    });
  } catch (error) {
    logger.log("error", error);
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
    const responseData = {
      ...data,
      items: getConditionalData(data.items) as typeof data.items | null,
    };
    res.status(200).json({ success: true, message: "Products fetched", ...responseData });
  } catch {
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
      data: getConditionalData(brand),
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const getAllBrands = async (req: Request, res: Response) => {
  try {
    const data = await brandServices.getAllBrandsService({
      page: req.query.page as string | undefined,
      limit: req.query.limit as string | undefined,
      sort: req.query.sort as string | undefined,
    });
    const responseData = {
      ...data,
      items: getConditionalData(data.items) as typeof data.items | null,
    };
    res.status(200).json({ success: true, message: "Brands fetched successfully", ...responseData });
  } catch {
    res.status(500).json({ success: false, message: "Failed to fetch brands" });
  }
};

const deleteBrand = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const brand = await brandServices.deleteBrandService(id);
    res.status(200).json({
      success: true,
      message: "Brand deleted successfully",
      data: getConditionalData(brand),
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("not found") ? 404 : 400;
    res.status(statusCode).json({ success: false, message: errorMessage });
  }
};

export const brandController = {
  createBrand,
  getBrands,
  updateBrand,
  getAllBrands,
  deleteBrand
};
