import dotenv from "dotenv";
dotenv.config();

interface IEnvVars {
  PORT: string;
  MONGO_URI: string;
  NODE_ENV: "development" | "production";
  BCRYPT_SALT_ROUND: string;
  JWT_ACCESS_SECRET: string;
  JWT_ACCESS_EXPIRES: string;
  JWT_REFRESH_SECRET: string;
  JWT_REFRESH_EXPIRES: string;
  ADMIN_EMAIL: string;
  ADMIN_PASSWORD: string;
  CLOUDINARY_CLOUD_NAME: string;
  CLOUDINARY_API_KEY: string;
  CLOUDINARY_API_SECRET: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_CALLBACK_URL: string;
  FRONTEND_URL: string;
  EXPRESS_SESSION: string;
  SMTP_USER: string;
  SMTP_PASS: string;
  SMTP_HOST: string;
  SMTP_PORT: string;
  SMTP_FROM: string;
  GOOGLE_SCRIPT_URL: string;
  PATHAO_CLIENT_ID: string;
  PATHAO_CLIENT_SECRET: string;
  PATHAO_STORE_ID: string;
  PATHAO_BASE_URL: string;
  PATHAO_USERNAME: string;
  PATHAO_PASSWORD: string;
  PATHAO_GRANT_TYPE: string;
  STEADFAST_BASE_URL: string;
  STEADFAST_API_KEY: string;
  STEADFAST_SECRET_KEY: string;
}

const loadEnvVars = (): IEnvVars => {
  const requiredEnvVar: string[] = [
    "PORT",
    "MONGO_URI",
    "NODE_ENV",
    "BCRYPT_SALT_ROUND",
    "JWT_ACCESS_SECRET",
    "JWT_ACCESS_EXPIRES",
    "JWT_REFRESH_SECRET",
    "JWT_REFRESH_EXPIRES",
    "ADMIN_EMAIL",
    "ADMIN_PASSWORD",
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "GOOGLE_CALLBACK_URL",
    "FRONTEND_URL",
    "EXPRESS_SESSION",
    "SMTP_USER",
    "SMTP_PASS",
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_FROM",
    "GOOGLE_SCRIPT_URL",
    "PATHAO_CLIENT_ID",
    "PATHAO_CLIENT_SECRET",
    "PATHAO_STORE_ID",
    "PATHAO_BASE_URL",
    "PATHAO_USERNAME",
    "PATHAO_PASSWORD",
    "PATHAO_GRANT_TYPE",
    "STEADFAST_BASE_URL",
    "STEADFAST_API_KEY",
    "STEADFAST_SECRET_KEY",
  ];
  requiredEnvVar.forEach((key) => {
    if (!process.env[key]) {
      throw new Error(`env not found error -> ${key}`);
    }
  });
  return {
    PORT: process.env.PORT as string,
    MONGO_URI: process.env.MONGO_URI as string,
    NODE_ENV: process.env.NODE_ENV as "development" | "production",
    BCRYPT_SALT_ROUND: process.env.BCRYPT_SALT_ROUND as string,
    JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET as string,
    JWT_ACCESS_EXPIRES: process.env.JWT_ACCESS_EXPIRES as string,
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET as string,
    JWT_REFRESH_EXPIRES: process.env.JWT_REFRESH_EXPIRES as string,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL as string,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD as string,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME as string,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY as string,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET as string,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID as string,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET as string,
    GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL as string,
    FRONTEND_URL: process.env.FRONTEND_URL as string,
    EXPRESS_SESSION: process.env.EXPRESS_SESSION as string,
    SMTP_USER: process.env.SMTP_USER as string,
    SMTP_PASS: process.env.SMTP_PASS as string,
    SMTP_HOST: process.env.SMTP_HOST as string,
    SMTP_PORT: process.env.SMTP_PORT as string,
    SMTP_FROM: process.env.SMTP_FROM as string,
    GOOGLE_SCRIPT_URL: process.env.GOOGLE_SCRIPT_URL as string,
    PATHAO_CLIENT_ID: process.env.PATHAO_CLIENT_ID as string,
    PATHAO_CLIENT_SECRET: process.env.PATHAO_CLIENT_SECRET as string,
    PATHAO_STORE_ID: process.env.PATHAO_STORE_ID as string,
    PATHAO_BASE_URL: process.env.PATHAO_BASE_URL as string,
    PATHAO_USERNAME: process.env.PATHAO_USERNAME as string,
    PATHAO_PASSWORD: process.env.PATHAO_PASSWORD as string,
    PATHAO_GRANT_TYPE: process.env.PATHAO_GRANT_TYPE as string,
    STEADFAST_BASE_URL: process.env.STEADFAST_BASE_URL as string,
    STEADFAST_API_KEY: process.env.STEADFAST_API_KEY as string,
    STEADFAST_SECRET_KEY: process.env.STEADFAST_SECRET_KEY as string,
  };
};

export const envVars = loadEnvVars();
