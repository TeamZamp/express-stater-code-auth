import { Router } from "express";

import { twoFactorAuthController } from "../../controller/2FA/2fa.controller";
import { authMiddleware } from "../../middleware/auth.middleware";
import { RateLimitService } from "../../services/rate-limit/rate-limit";

const twoFactorAuthRouter = Router();
const rateLimitService = RateLimitService.getInstance();

twoFactorAuthRouter.use(rateLimitService.getAuthRateLimit());
twoFactorAuthRouter.use(authMiddleware.protect);

twoFactorAuthRouter.post(
  "/generate-secret",
  twoFactorAuthController.generate2FASecret,
);
twoFactorAuthRouter.post("/verify-code", twoFactorAuthController.verify2FACode);

export { twoFactorAuthRouter };
