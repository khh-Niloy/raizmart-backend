import { Request, Response } from "express";
import { offerServices } from "./offer.service";
import { getConditionalData } from "../../utils/responseHelper";

const createOffers = async (req: Request, res: Response) => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const files = (req as any).files;
    const urlLinks = req.body.urlLinks ? JSON.parse(req.body.urlLinks) : [];
    const endAts = req.body.endAts ? JSON.parse(req.body.endAts) : [];

    if (!files || files.length === 0) {
      return res.status(400).json({ success: false, message: "At least one image is required" });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const offersData = files.map((file: any, index: number) => {
      const endAtRaw = endAts[index];
      const endAtParsed = endAtRaw ? new Date(endAtRaw) : undefined;
      const endAt = endAtParsed && !isNaN(endAtParsed.getTime()) ? endAtParsed : undefined;

      return {
        imageUrl: file.path,
        urlLink: urlLinks[index] || undefined,
        endAt,
      };
    });

    const created = await offerServices.createOffersService(offersData);

    res.status(201).json({
      success: true,
      message: "Offers created successfully",
      data: getConditionalData(created),
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const getAllOffers = async (_req: Request, res: Response) => {
  try {
    const offers = await offerServices.getAllOffersService();
    res.status(200).json({ success: true, message: "Offers fetched successfully", data: getConditionalData(offers) });
  } catch {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const getOfferById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const offer = await offerServices.getOfferByIdService(id);
    res.status(200).json({
      success: true,
      message: "Offer fetched successfully",
      data: getConditionalData(offer),
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("not found") ? 404 : 500;
    res.status(statusCode).json({
      success: false,
      message: errorMessage,
    });
  }
};

const updateOffer = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // Handle image upload - if new image is provided, use it; otherwise keep existing
    let imageUrl: string | undefined = req.body.imageUrl; // Allow passing existing imageUrl in body
    
    // If new image file is uploaded, use the uploaded file path (takes priority)
    if (req.file && req.file.path) {
      imageUrl = req.file.path;
    }

    // Build update payload - only include fields that are provided
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const payload: any = {};
    
    // Handle imageUrl - only include if actually provided (not empty string)
    if (imageUrl !== undefined && imageUrl.trim() !== "") {
      payload.imageUrl = imageUrl;
    }

    // Handle urlLink - can be empty string to clear
    if (req.body.urlLink !== undefined) {
      payload.urlLink = req.body.urlLink;
    }

    // Handle endAt - parse if provided as string
    if (req.body.endAt !== undefined) {
      if (req.body.endAt === "" || req.body.endAt === null) {
        payload.endAt = undefined;
      } else {
        // Try to parse as ISO date string
        const parsedDate = new Date(req.body.endAt);
        if (!isNaN(parsedDate.getTime())) {
          payload.endAt = parsedDate;
        } else {
          return res.status(400).json({
            success: false,
            message: "Invalid endAt date format. Use ISO 8601 format (e.g., 2024-12-31T23:59:59.000Z)",
          });
        }
      }
    }

    // Handle status
    if (req.body.status !== undefined) {
      if (req.body.status === "active" || req.body.status === "inactive") {
        payload.status = req.body.status;
      } else {
        return res.status(400).json({
          success: false,
          message: "Status must be either 'active' or 'inactive'",
        });
      }
    }

    // Update the offer
    const updatedOffer = await offerServices.updateOfferService(id, payload);

    res.status(200).json({
      success: true,
      message: "Offer updated successfully",
      data: updatedOffer,
    });
  } catch (error) {
    const errorMessage = (error as Error).message;
    const statusCode = errorMessage.includes("not found") ? 404 : 400;
    res.status(statusCode).json({
      success: false,
      message: errorMessage,
    });
  }
};

export const offerController = {
  createOffers,
  getAllOffers,
  getOfferById,
  updateOffer,
};


