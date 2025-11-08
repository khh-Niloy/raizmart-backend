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

const toggleFreeDelivery = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { isFreeDelivery } = req.body;

    const product = await productServices.toggleFreeDeliveryService(id, isFreeDelivery);
    res.status(200).json({
      success: true,
      message: `Product ${isFreeDelivery ? 'set to' : 'unset from'} free delivery successfully`,
      data: product,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to toggle free delivery status",
    });
  }
};

const getProductsBySlugs = async (req: Request, res: Response) => {
  try {
    const data = await productServices.getProductsBySlugsService({
      category: req.query.category as string | undefined,
      subcategory: req.query.subcategory as string | undefined,
      subsubcategory: req.query.subsubcategory as string | undefined,
      page: req.query.page as string | undefined,
      limit: req.query.limit as string | undefined,
      sort: req.query.sort as string | undefined,
    });
    res.status(200).json({ success: true, message: "Products fetched", ...data });
  } catch (error: any) {
    const status = error.status || 400;
    res.status(status).json({ success: false, message: error.message || "Failed to fetch products" });
  }
};

const getProductBySlug = async (req: Request, res: Response) => {
  try {
    const { slug } = req.query as { slug?: string };
    console.log("slug", slug);
    if (!slug) {
      return res.status(400).json({ success: false, message: "slug is required" });
    }
    const product = await productServices.getProductBySlugService(slug);
    console.log("product", product);
    res.status(200).json({ success: true, message: "Product fetched", data: product });
  } catch (error: any) {
    const status = error.status || 404;
    res.status(status).json({ success: false, message: error.message || "Product not found" });
  }
};

const searchProducts = async (req: Request, res: Response) => {
  try {
    const data = await productServices.searchProductsService({
      q: req.query.q as string,
      page: req.query.page as string | undefined,
      limit: req.query.limit as string | undefined,
      sort: req.query.sort as string | undefined,
    });
    res.status(200).json({ success: true, message: "Products fetched", ...data });
  } catch (error: any) {
    const status = error.status || 400;
    res.status(status).json({ success: false, message: error.message || "Failed to search products" });
  }
};

const getAllProductsStock = async (_req: Request, res: Response) => {
  try {
    const stockData = await productServices.getAllProductsStockService();
    res.status(200).json({
      success: true,
      message: "All products stock fetched successfully",
      data: stockData,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

export const productController = {
  createProduct,
  getProducts,
  getFeaturedProducts,
  getProductsBySlugs,
  searchProducts,
  getProductBySlug,
  getProductById,
  updateProduct,
  toggleFeatured,
  toggleFreeDelivery,
  getAllProductsStock,
};
