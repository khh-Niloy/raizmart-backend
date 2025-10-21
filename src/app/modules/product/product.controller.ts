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

export const productController = {
  createProduct,
  getProducts,
};
