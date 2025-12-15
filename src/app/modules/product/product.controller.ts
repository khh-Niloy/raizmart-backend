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

const getProducts = async (req: Request, res: Response) => {
  try {
    const data = await productServices.getProductsService({
      page: req.query.page as string | undefined,
      limit: req.query.limit as string | undefined,
      sort: req.query.sort as string | undefined,
      status: req.query.status as string | undefined,
    });
    const responseData = {
      ...data,
      items: getConditionalData(data.items) as typeof data.items | null,
    };
    res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      ...responseData,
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

const getBrandProducts = async (_req: Request, res: Response) => {
  try {
    const products = await productServices.getBrandProductsService();
    res.status(200).json({
      success: true,
      message: "Brand products fetched successfully",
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

const toggleNewArrival = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { isNewArrival } = req.body;
    
    const product = await productServices.toggleNewArrivalService(id, isNewArrival);
    res.status(200).json({
      success: true,
      message: `Product ${isNewArrival ? 'added to' : 'removed from'} new arrivals successfully`,
      data: getConditionalData(product),
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to toggle new arrival status",
    });
  }
};

const toggleBrandProduct = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { isBrandProduct } = req.body;
    
    const product = await productServices.toggleBrandProductService(id, isBrandProduct);
    res.status(200).json({
      success: true,
      message: `Product ${isBrandProduct ? 'added to' : 'removed from'} brand products successfully`,
      data: getConditionalData(product),
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to toggle brand product status",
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
    const limitStr = req.query.limit as string | undefined;
    const limit = limitStr ? Number(limitStr) : undefined;

    const data = await productServices.getProductOrderSummaryService({
      productId: req.query.productId as string | undefined,
      limit: limit && !Number.isNaN(limit) && limit > 0 ? limit : undefined,
      period: req.query.period as "day" | "week" | "month" | undefined,
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
      status: req.query.status as string | undefined,
    });

    res.status(200).json({
      success: true,
      message: "Product order summary fetched successfully",
      data: getConditionalData(data),
    });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to fetch product order summary",
    });
  }
};

export const productController = {
  createProduct,
  deleteProduct,
  getProducts,
  getNewArrivals,
  getFeaturedProducts,
  getTrendingProducts,
  getBrandProducts,
  getProductsBySlugs,
  searchProducts,
  getProductBySlug,
  getProductById,
  updateProduct,
  toggleFeatured,
  toggleFreeDelivery,
  toggleTrending,
  toggleNewArrival,
  toggleBrandProduct,
  getAllProductsStock,
  getProductOrderSummary,
};
