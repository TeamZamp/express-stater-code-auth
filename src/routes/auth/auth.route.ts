import { Router } from "express";
import { RateLimitService } from "../../services/rate-limit/rate-limit";

import { authController } from "../../controller/auth/auth.controller";

const authRouter = Router();

const rateLimitService = RateLimitService.getInstance();

authRouter.use(rateLimitService.getAuthRateLimit());
authRouter.post("/register", authController.register);
authRouter.get("/verify-email", authController.verifyEmail);
authRouter.post("/login", authController.login);
authRouter.post("/resend-verification", authController.resendVerificationEmail);

export { authRouter };
