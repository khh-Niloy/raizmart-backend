import { Request, Response } from "express";
import { productServices } from "./product.service";
import { logger } from "../../utils/logger";
import { getConditionalData } from "../../utils/responseHelper";

const createProduct = async (req: Request, res: Response) => {
  try {
    logger.log('Raw req.body:', req.body);
    logger.log('Raw req.files:', req.files);

    const product = await productServices.createProductService(req.body, req.files as Express.Multer.File[]);
    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: getConditionalData(product),
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const deleteProduct = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const product = await productServices.deleteProductService(id);
    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      data: getConditionalData(product),
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    const status = error.message === "Product not found" ? 404 : 400;
    res.status(status).json({
      success: false,
      message: error.message || "Failed to delete product",
    });
  }
};

const getNewArrivals = async (_req: Request, res: Response) => {
  try {
    const products = await productServices.getNewArrivalsService();
    res.status(200).json({
      success: true,
      message: "New arrivals fetched successfully",
      data: getConditionalData(products),
    });
  } catch {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getProducts = async (_req: Request, res: Response) => {
  try {
    const products = await productServices.getProductsService();
    res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      data: getConditionalData(products),
    });
  } catch {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getFeaturedProducts = async (_req: Request, res: Response) => {
  try {
    const products = await productServices.getFeaturedProductsService();
    res.status(200).json({
      success: true,
      message: "Featured products fetched successfully",
      data: getConditionalData(products),
    });
  } catch {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getTrendingProducts = async (_req: Request, res: Response) => {
  try {
    const products = await productServices.getTrendingProductsService();
    res.status(200).json({
      success: true,
      message: "Trending products fetched successfully",
      data: getConditionalData(products),
    });
  } catch {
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
      data: getConditionalData(product),
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
      data: getConditionalData(product),
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
      data: getConditionalData(product),
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
      data: getConditionalData(product),
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to toggle free delivery status",
    });
  }
};

const toggleTrending = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { isTrending } = req.body;

    const product = await productServices.toggleTrendingService(id, isTrending);
    res.status(200).json({
      success: true,
      message: `Product ${isTrending ? 'set to' : 'unset from'} trending successfully`,
      data: getConditionalData(product),
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to toggle trending status",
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
    const responseData = {
      ...data,
      items: getConditionalData(data.items) as typeof data.items | null,
    };
    res.status(200).json({ success: true, message: "Products fetched", ...responseData });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    const status = error.status || 400;
    res.status(status).json({ success: false, message: error.message || "Failed to fetch products" });
  }
};

const getProductBySlug = async (req: Request, res: Response) => {
  try {
    const { slug } = req.query as { slug?: string };
    logger.log("slug", slug);
    if (!slug) {
      return res.status(400).json({ success: false, message: "slug is required" });
    }
    const product = await productServices.getProductBySlugService(slug);
    logger.log("product", product);
    res.status(200).json({ success: true, message: "Product fetched", data: getConditionalData(product) });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    const responseData = {
      ...data,
      items: getConditionalData(data.items) as typeof data.items | null,
    };
    res.status(200).json({ success: true, message: "Products fetched", ...responseData });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
      data: getConditionalData(stockData),
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const getProductOrderSummary = async (req: Request, res: Response) => {
  try {
    const { productId, limit, period, startDate, endDate } = req.query;
    const parsedLimit =
      typeof limit === "string" && !Number.isNaN(Number(limit)) && Number(limit) > 0
        ? Number(limit)
        : undefined;

    const summary = await productServices.getProductOrderSummaryService({
      productId: typeof productId === "string" ? productId : undefined,
      limit: parsedLimit,
      period:
        period === "day" || period === "week" || period === "month"
          ? period
          : undefined,
      startDate: typeof startDate === "string" ? startDate : undefined,
      endDate: typeof endDate === "string" ? endDate : undefined,
    });

    res.status(200).json({
      success: true,
      message: "Product order summary fetched successfully",
      data: getConditionalData(summary),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: getConditionalData(error),
    });
  }
};

export const productController = {
  createProduct,
  getProducts,
  getNewArrivals,
  getFeaturedProducts,
  getTrendingProducts,
  getProductsBySlugs,
  searchProducts,
  getProductBySlug,
  getProductById,
  updateProduct,
  toggleFeatured,
  toggleFreeDelivery,
  toggleTrending,
  getAllProductsStock,
  getProductOrderSummary,
  deleteProduct,
};
