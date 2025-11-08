import { Request, Response } from "express";
import { featuredItemServices } from "./featuredItem.service";

const createFeaturedItem = async (req: Request, res: Response) => {
  try {
    const result = await featuredItemServices.createFeaturedItemService(req.body);
    res.status(201).json({
      success: true,
      message: "Featured item created successfully",
      data: result,
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to create featured item",
    });
  }
};

const getFeaturedItems = async (req: Request, res: Response) => {
  try {
    const result = await featuredItemServices.getFeaturedItemsService();
    res.status(200).json({
      success: true,
      message: "Featured items retrieved successfully",
      data: result,
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to get featured items",
    });
  }
};

const updateFeaturedItem = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await featuredItemServices.updateFeaturedItemService(id, req.body);
    res.status(200).json({
      success: true,
      message: "Featured item updated successfully",
      data: result,
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to update featured item",
    });
  }
};

const deleteFeaturedItem = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await featuredItemServices.deleteFeaturedItemService(id);
    res.status(200).json({
      success: true,
      message: "Featured item deleted successfully",
      data: result,
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to delete featured item",
    });
  }
};

export const featuredItemController = {
  createFeaturedItem,
  getFeaturedItems,
  updateFeaturedItem,
  deleteFeaturedItem,
};
