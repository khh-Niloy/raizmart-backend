import cloudinaryLib, { UploadApiResponse } from "cloudinary";
import { envVars } from "./env";
import stream from "stream";
import { logger } from "../utils/logger";

const cloudinary = cloudinaryLib.v2;

cloudinary.config({
  cloud_name: envVars.CLOUDINARY_CLOUD_NAME,
  api_key: envVars.CLOUDINARY_API_KEY,
  api_secret: envVars.CLOUDINARY_API_SECRET,
});

export const cloudinaryFileUpload = cloudinary;

export const uploadBufferToCloudinary = async (
  buffer: Buffer,
  fileName: string
): Promise<UploadApiResponse | undefined> => {
  try {
    return new Promise((resolve, reject) => {
      const public_id = `pdf/${fileName}-${Date.now()}`;

      const bufferStream = new stream.PassThrough();
      bufferStream.end(buffer);

      cloudinary.uploader
        .upload_stream(
          {
            resource_type: "auto",
            public_id: public_id,
            folder: "pdf",
          },
          (error, result) => {
            if (error) {
              return reject(error);
            }
            resolve(result);
          }
        )
        .end(buffer);
    });
    /* eslint-disable @typescript-eslint/no-explicit-any */
  } catch (error: any) {
    logger.log(error);
    throw new Error(`Error uploading file ${error.message}`);
  }
};

export const deleteImageFromCloudinary = async (url: string) => {
  try {
    const regex = /\/v\d+\/(.*?)\.(jpg|jpeg|png|gif|webp)$/i;

    const match = url.match(regex);

    if (match && match[1]) {
      const public_id = match[1];
      await cloudinary.uploader.destroy(public_id);
      logger.log(`File ${public_id} is deleted from cloudinary`);
    }
  } catch (error) {
    logger.log(error);
  }
};
