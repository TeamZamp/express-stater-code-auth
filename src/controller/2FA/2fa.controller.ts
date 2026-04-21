import type { Request, Response } from "express";

import { DatabaseService } from "../../services/db-service/db";
import { LoggerService } from "../../services/logger-service/logger";
import { TwoFactorAuthService } from "../../services/twoFactorAuth/twoFactor";
import { ApiError } from "../../utils/handellers/apiError";
import { asyncHandler } from "../../utils/handellers/asyncHandeller";
import { ResponseHandeller } from "../../utils/handellers/responseHandeller";

export class TwoFactorAuthController {
  private static instance: TwoFactorAuthController;
  private readonly logger = LoggerService.getInstance().withService(
    "two-factor-auth-controller",
  );
  private readonly db = DatabaseService.getInstance();
  private readonly twoFactorAuthService = TwoFactorAuthService.getInstance();

  private constructor() {}

  public static getInstance(): TwoFactorAuthController {
    if (!TwoFactorAuthController.instance) {
      TwoFactorAuthController.instance = new TwoFactorAuthController();
    }

    return TwoFactorAuthController.instance;
  }

  public generate2FASecret = asyncHandler(
    async (req: Request, res: Response): Promise<Response> => {
      const authenticatedUser = req.user;

      if (!authenticatedUser) {
        throw new ApiError(401, "Unauthorized");
      }

      const userModel = this.db.getModel("User");
      const dbUser = await userModel.findById(authenticatedUser.userId);

      if (!dbUser) {
        throw new ApiError(404, "User not found");
      }

      const twoFactorSecret = await this.twoFactorAuthService.generate2FASecret(
        dbUser.email,
      );

      dbUser.twoFactorSecret = twoFactorSecret.secret;
      dbUser.twoFactorEnabled = false;
      await dbUser.save();

      this.logger.info("Two-factor secret generated successfully", {
        userId: String(dbUser._id),
        email: dbUser.email,
      });

      return ResponseHandeller.success(
        res,
        "Two-factor secret generated successfully",
        {
          secret: twoFactorSecret.secret,
          otpauthUrl: twoFactorSecret.otpauthUrl,
          qrCodeDataUrl: twoFactorSecret.qrCodeDataUrl,
        },
      );
    },
  );

  public verify2FACode = asyncHandler(
    async (req: Request, res: Response): Promise<Response> => {
      const authenticatedUser = req.user;
      const { code } = req.body as { code?: string };

      if (!authenticatedUser) {
        throw new ApiError(401, "Unauthorized");
      }

      if (!code) {
        throw new ApiError(400, "Two-factor authentication code is required", [
          {
            field: "code",
            message: "Please provide a valid 2FA code",
          },
        ]);
      }

      const userModel = this.db.getModel("User");
      const dbUser = await userModel.findById(authenticatedUser.userId);

      if (!dbUser) {
        throw new ApiError(404, "User not found");
      }

      if (!dbUser.twoFactorSecret) {
        throw new ApiError(400, "Two-factor authentication is not set up", [
          {
            field: "twoFactorSecret",
            message: "Generate a 2FA secret before verifying the code",
          },
        ]);
      }

      this.twoFactorAuthService.assertValid2FACode(
        code,
        dbUser.twoFactorSecret,
      );

      dbUser.twoFactorEnabled = true;
      await dbUser.save();

      this.logger.info("Two-factor authentication verified successfully", {
        userId: String(dbUser._id),
        email: dbUser.email,
      });

      return ResponseHandeller.success(
        res,
        "Two-factor authentication verified successfully",
        {
          twoFactorEnabled: dbUser.twoFactorEnabled,
        },
      );
    },
  );
}

export const twoFactorAuthController = TwoFactorAuthController.getInstance();
