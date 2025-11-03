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

export const offerServices = {
  createOffersService,
  getAllOffersService,
};


