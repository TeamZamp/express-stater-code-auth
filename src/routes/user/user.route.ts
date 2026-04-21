import { Router } from "express";
import { RateLimitService } from "../../services/rate-limit/rate-limit";
import { userController } from "../../controller/user/user.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const userRouter = Router();

const rateLimitService = RateLimitService.getInstance();

userRouter.use(rateLimitService.getGeneralRateLimit());
userRouter.get(
  "/profile",
  authMiddleware.protect,
  authMiddleware.authorize("user"),
  userController.getProfile,
);

export { userRouter };
