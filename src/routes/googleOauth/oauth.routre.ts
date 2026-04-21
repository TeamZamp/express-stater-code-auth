import { Router } from "express";
import { RateLimitService } from "../../services/rate-limit/rate-limit";
import { GoogleOAuthController } from "../../controller/googleOauth/oauth.controller";

const googleOauthRouter = Router();

const rateLimitService = RateLimitService.getInstance();

googleOauthRouter.use(rateLimitService.getAuthRateLimit());
googleOauthRouter.get(
  "/start",
  GoogleOAuthController.getInstance().googleAuthStart,
);
googleOauthRouter.get(
  "/callback",
  GoogleOAuthController.getInstance().googleAuthCallback,
);

export { googleOauthRouter };
