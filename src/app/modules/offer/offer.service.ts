import { IOffer } from "./offer.interface";
import { Offer } from "./offer.model";

const createOffersService = async (offersData: Partial<IOffer>[]) => {
  offersData.forEach((item, index) => {
    if (!item.imageUrl) {
      throw new Error(`imageUrl is required for offer ${index + 1}`);
    }
  });

  const created = await Offer.insertMany(offersData);
  return created;
};

const getAllOffersService = async () => {
  const offers = await Offer.find().sort({ createdAt: -1 });
  return offers;
};

const getOfferByIdService = async (id: string) => {
  const offer = await Offer.findById(id);
  if (!offer) {
    throw new Error("Offer not found");
  }
  return offer;
};

const updateOfferService = async (id: string, payload: Partial<IOffer>) => {
  // Check if offer exists
  const existingOffer = await Offer.findById(id);
  if (!existingOffer) {
    throw new Error("Offer not found");
  }

  // Build update data object - only include fields that are provided
  const updateData: Partial<IOffer> = {};

  // Handle imageUrl - only update if provided (controller already filters empty strings)
  if (payload.imageUrl !== undefined) {
    updateData.imageUrl = payload.imageUrl;
  }

  // Handle urlLink - allow empty string to clear it
  if (payload.urlLink !== undefined) {
    updateData.urlLink = payload.urlLink && payload.urlLink.trim() !== "" ? payload.urlLink : undefined;
  }

  // Handle endAt - validate date (controller already handles string conversion)
  if (payload.endAt !== undefined) {
    if (payload.endAt === null) {
      updateData.endAt = undefined;
    } else {
      // Ensure it's a valid Date object
      if (payload.endAt instanceof Date) {
        if (isNaN(payload.endAt.getTime())) {
          throw new Error("Invalid endAt date format");
        }
        updateData.endAt = payload.endAt;
      } else {
        // Fallback: if somehow a non-Date was passed, try to convert it
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const endAtDate = new Date(payload.endAt as any);
        if (isNaN(endAtDate.getTime())) {
          throw new Error("Invalid endAt date format");
        }
        updateData.endAt = endAtDate;
      }
    }
  }

  // Handle status
  if (payload.status !== undefined) {
    updateData.status = payload.status;
  }

  // Update the offer
  const updatedOffer = await Offer.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  });

  if (!updatedOffer) {
    throw new Error("Failed to update offer");
  }

  return updatedOffer;
};

export const offerServices = {
  createOffersService,
  getAllOffersService,
  getOfferByIdService,
  updateOfferService,
};


