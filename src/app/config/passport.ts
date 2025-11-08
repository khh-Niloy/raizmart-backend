/* eslint-disable @typescript-eslint/no-explicit-any */
import passport, { Profile } from "passport";
import {
  Strategy as GoogelStrategy,
  VerifyCallback,
} from "passport-google-oauth20";
import { envVars } from "./env";
import { User } from "../modules/user/user.model";
import { Role } from "../modules/user/user.interface";
import { logger } from "../utils/logger";

passport.use(
  new GoogelStrategy(
    {
      clientID: envVars.GOOGLE_CLIENT_ID,
      clientSecret: envVars.GOOGLE_CLIENT_SECRET,
      callbackURL: envVars.GOOGLE_CALLBACK_URL,
    },
    async (
      accessToken: string,
      refreshToken: string,
      profile: Profile,
      done: VerifyCallback
    ) => {
      try {
        const email = profile.emails?.[0]?.value;

        if (!email) {
          return done(null, false, { message: "email not found" });
        }

        let user = await User.findOne({ email });

        if (user?.isDeleted) {
          throw new Error("user is deleted!");
        }

        // if (!user?.isVerified) {
        //   throw new Error("user is not verified!");
        // }

        if (!user) {
          user = await User.create({
            email: email,
            name: profile.displayName,
            picture: profile.photos?.[0].value,
            role: Role.USER,
            isVerified: true,
            auths: [
              {
                provider: "google",
                providerId: profile.id,
              },
            ],
          });
        }

        return done(null, user);
      } catch (error) {
        logger.log(error);
        return done(error);
      }
    }
  )
);

passport.serializeUser((user: any, done: (err: any, id?: unknown) => void) => {
  done(null, user._id);
});

passport.deserializeUser(async (id: string, done: any) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    logger.log(error);
    done(error);
  }
});
