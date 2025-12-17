import express from "express";
import { Request, Response } from "express";
import cookieParser from "cookie-parser";
import { routes } from "./routes";
import cors from "cors";
import passport from "passport";
import "./app/config/passport";
import { envVars } from "./app/config/env";
import expressSession from "express-session";
import MongoStore from "connect-mongo";
export const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(
  expressSession({
    secret: envVars.EXPRESS_SESSION,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: envVars.MONGO_URI,
    }),
  })
);
app.use(passport.initialize());
app.use(passport.session());

app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "https://raizmart-frontend.vercel.app",
    ],
    credentials: true,
  })
);

app.use("/api/v1", routes);

app.get("/", (req: Request, res: Response) => {
  res.send("Welcome to the Raizmart Backend");
});
