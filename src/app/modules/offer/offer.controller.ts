import { Request, Response } from "express";
import { offerServices } from "./offer.service";

const createOffers = async (req: Request, res: Response) => {
  try {
    const files = (req as any).files;
    const urlLinks = req.body.urlLinks ? JSON.parse(req.body.urlLinks) : [];
    const endAts = req.body.endAts ? JSON.parse(req.body.endAts) : [];

    if (!files || files.length === 0) {
      return res.status(400).json({ success: false, message: "At least one image is required" });
    }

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
      data: created,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

const getAllOffers = async (_req: Request, res: Response) => {
  try {
    const offers = await offerServices.getAllOffersService();
    res.status(200).json({ success: true, message: "Offers fetched successfully", data: offers });
  } catch (_error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const offerController = {
  createOffers,
  getAllOffers,
};


