import type { Request, Response } from "express";
import crypto from "crypto";

import { OAuth2Client } from "google-auth-library";

import { DatabaseService } from "../../services/db-service/db";
import { EnvironmentService } from "../../services/config-service/environment";
import { JWTService } from "../../services/jwt/jwtService";
import { LoggerService } from "../../services/logger-service/logger";
import { BcryptService } from "../../utils/bcrypt/hash";
import { ApiError } from "../../utils/handellers/apiError";
import { asyncHandeller } from "../../utils/handellers/asyncHandeller";
import { ResponseHandeller } from "../../utils/handellers/responseHandeller";

export class GoogleOAuthController {
  private static instance: GoogleOAuthController;
  private readonly logger = LoggerService.getInstance().withService(
    "google-oauth-controller",
  );
  private readonly userModel = DatabaseService.getInstance().getModel("User");
  private readonly env = EnvironmentService.getInstance();
  private readonly jwtService = JWTService.getInstance();
  private readonly bcryptService = BcryptService.getInstance();
  private readonly googleClientId = this.env.get("GOOGLE_CLIENT_ID");
  private readonly googleClientSecret = this.env.get("GOOGLE_CLIENT_SECRET");
  private readonly googleCallbackURL = this.env.get("GOOGLE_CALLBACK_URL");
  private constructor(googleClientId?: string, googleClientSecret?: string) {
    this.googleClientId = googleClientId || this.googleClientId;
    this.googleClientSecret = googleClientSecret || this.googleClientSecret;
    this.googleCallbackURL = this.googleCallbackURL;
    if (
      !this.googleClientId ||
      !this.googleClientSecret ||
      !this.googleCallbackURL
    ) {
      this.logger.error("Google OAuth credentials are not properly configured");
    }
  }

  public static getInstance(): GoogleOAuthController {
    if (!GoogleOAuthController.instance) {
      GoogleOAuthController.instance = new GoogleOAuthController();
    }
    return GoogleOAuthController.instance;
  }

  private createGoogleClient() {
    return new OAuth2Client(
      this.googleClientId,
      this.googleClientSecret,
      this.googleCallbackURL,
    );
  }

  public getGoogleClient(): OAuth2Client {
    return this.createGoogleClient();
  }

  private getRefreshCookieOptions() {
    const isProduction = this.env.get("NODE_ENV") === "production";

    return {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax" as const,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    };
  }

  public googleAuthStart = asyncHandeller(async (_req: Request, res: Response) => {
    const googleClient = this.getGoogleClient();
    const authUrl = googleClient.generateAuthUrl({
      access_type: "offline",
      scope: ["profile", "email", "openid"],
    });
    res.redirect(authUrl);
  });

  public googleAuthCallback = asyncHandeller(async (req: Request, res: Response) => {
    const code = (req.query.code as string) || undefined;

    if (!code) {
      throw new ApiError(400, "Authorization code is missing");
    }

    const googleClient = this.getGoogleClient();
    const { tokens } = await googleClient.getToken(code);

    if (!tokens.id_token) {
      throw new ApiError(
        400,
        "ID token is missing in the response from Google",
      );
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: this.googleClientId,
    });

    const payload = ticket.getPayload();

    if (!payload || !payload.sub || !payload.email) {
      throw new ApiError(400, "Invalid ID token payload");
    }

    const emailVerified = payload.email_verified === true;
    const normalizedEmail = payload.email.toLowerCase().trim();
    const displayName =
      payload.name?.trim() ||
      [payload.given_name, payload.family_name].filter(Boolean).join(" ").trim() ||
      normalizedEmail.split("@")[0];

    let user = await this.userModel.findOne({ email: normalizedEmail });

    if (!user) {
      const randomPassword = crypto.randomBytes(32).toString("hex");
      const hashedPassword =
        await this.bcryptService.hashPassword(randomPassword);

      user = await this.userModel.create({
        email: normalizedEmail,
        password: hashedPassword,
        isEmailVerified: emailVerified,
        name: displayName,
      });
    } else {
      let shouldSave = false;

      if (!user.isEmailVerified && emailVerified) {
        user.isEmailVerified = true;
        shouldSave = true;
      }

      if (!user.name && displayName) {
        user.name = displayName;
        shouldSave = true;
      }

      if (shouldSave) {
        await user.save();
      }
    }

    const access_token = this.jwtService.signAccessToken(
      {
        userId: user._id,
        email: user.email,
        role: user.role,
        tokenVersion: user.tokenVersion,
      },
      "30m",
    );
    const refresh_token = this.jwtService.signRefreshToken(
      {
        userId: user._id,
        email: user.email,
        role: user.role,
        tokenVersion: user.tokenVersion,
      },
      "7d",
    );

    res.cookie("refresh_token", refresh_token, this.getRefreshCookieOptions());

    this.logger.info("Google OAuth authentication successful", {
      userId: String(user._id),
      email: user.email,
    });

    return ResponseHandeller.login(res, "Authentication successful", {
      access_token,
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    });
  });
}
