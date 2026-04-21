import type { Request, Response } from "express";

import { DatabaseService } from "../../services/db-service/db";
import { LoggerService } from "../../services/logger-service/logger";
import { ApiError } from "../../utils/handellers/apiError";
import { asyncHandeller } from "../../utils/handellers/asyncHandeller";
import { ResponseHandeller } from "../../utils/handellers/responseHandeller";

export class UserController {
  private static instance: UserController;
  private readonly logger =
    LoggerService.getInstance().withService("user-controller");
  private readonly userModel = DatabaseService.getInstance().getModel("User");

  private constructor() {}

  public static getInstance(): UserController {
    if (!UserController.instance) {
      UserController.instance = new UserController();
    }

    return UserController.instance;
  }

  public getProfile = asyncHandeller(
    async (req: Request, res: Response): Promise<Response> => {
      const authenticatedUser = req.user;
      if (!authenticatedUser) {
        throw new ApiError(401, "Unauthorized");
      }

      return ResponseHandeller.success(res, "Profile fetched successfully", {
        user: {
          userId: authenticatedUser?.userId,
          email: authenticatedUser?.email,
          role: authenticatedUser?.role,
        },
      });
    },
  );
}

export const userController = UserController.getInstance();
