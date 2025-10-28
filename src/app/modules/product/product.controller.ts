import { Request, Response } from "express";
import { productServices } from "./product.service";

const createProduct = async (req: Request, res: Response) => {
  try {
    console.log('Raw req.body:', req.body);
    console.log('Raw req.files:', req.files);

    const product = await productServices.createProductService(req.body, req.files as Express.Multer.File[]);
    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const getProducts = async (_req: Request, res: Response) => {
  try {
    const products = await productServices.getProductsService();
    res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      data: products,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getFeaturedProducts = async (_req: Request, res: Response) => {
  try {
    const products = await productServices.getFeaturedProductsService();
    res.status(200).json({
      success: true,
      message: "Featured products fetched successfully",
      data: products,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getProductById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const product = await productServices.getProductByIdService(id);
    res.status(200).json({
      success: true,
      message: "Product fetched successfully",
      data: product,
    });
  } catch (error: any) {
    res.status(404).json({
      success: false,
      message: error.message || "Product not found",
    });
  }
};

const updateProduct = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const product = await productServices.updateProductService(
      id, 
      req.body, 
      req.files as Express.Multer.File[]
    );
    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to update product",
    });
  }
};

const toggleFeatured = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { isFeatured } = req.body;
    
    const product = await productServices.toggleFeaturedService(id, isFeatured);
    res.status(200).json({
      success: true,
      message: `Product ${isFeatured ? 'added to' : 'removed from'} featured successfully`,
      data: product,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to toggle featured status",
    });
  }
};

export const productController = {
  createProduct,
  getProducts,
  getFeaturedProducts,
  getProductById,
  updateProduct,
  toggleFeatured,
};
