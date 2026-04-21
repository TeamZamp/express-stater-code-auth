import type { Request, Response } from "express";
import type { JwtPayload } from "jsonwebtoken";

import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../../types/zod/auth.schema";

import crypto from "crypto";

import { DatabaseService } from "../../services/db-service/db";
import { LoggerService } from "../../services/logger-service/logger";
import { asyncHandeller } from "../../utils/handellers/asyncHandeller";
import { ApiError } from "../../utils/handellers/apiError";
import { ResponseHandeller } from "../../utils/handellers/responseHandeller";
import { BcryptService } from "../../utils/bcrypt/hash";
import { addSendEmailJob } from "../../queues/sendEmail";
import { JWTService } from "../../services/jwt/jwtService";
import { EnvironmentService } from "../../services/config-service/environment";
import { TwoFactorAuthService } from "../../services/twoFactorAuth/twoFactor";

export class AuthController {
  private readonly logger: LoggerService;
  private readonly db: DatabaseService;
  private readonly bcrypt: BcryptService;
  private readonly jwt: JWTService;
  private readonly envService: EnvironmentService;
  private readonly twoFactorAuthService: TwoFactorAuthService;
  private static instance: AuthController;

  public static getInstance(): AuthController {
    if (!AuthController.instance) {
      AuthController.instance = new AuthController();
    }
    return AuthController.instance;
  }

  constructor(
    logger: LoggerService = LoggerService.getInstance(),
    db: DatabaseService = DatabaseService.getInstance(),
    bcrypt: BcryptService = BcryptService.getInstance(),
    jwt: JWTService = JWTService.getInstance(),
    envService: EnvironmentService = EnvironmentService.getInstance(),
    twoFactorAuthService: TwoFactorAuthService =
      TwoFactorAuthService.getInstance(),
  ) {
    this.logger = logger;
    this.db = db;
    this.bcrypt = bcrypt;
    this.jwt = jwt;
    this.envService = envService;
    this.twoFactorAuthService = twoFactorAuthService;
  }

  private getRefreshCookieOptions() {
    const isProduction = this.envService.get("NODE_ENV") === "production";

    return {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax" as const,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    };
  }

  public register = asyncHandeller(async (req: Request, res: Response) => {
    const userModel = this.db.getModel("User");

    const parsedData = registerSchema.safeParse(req.body);

    if (!parsedData.success) {
      throw new ApiError(
        400,
        "Validation failed",
        parsedData.error.issues.map((issue) => ({
          field: issue.path.join(".") || "root",
          message: issue.message,
        })),
      );
    }

    const existingUser = await userModel.findOne({
      email: parsedData.data.email,
    });

    if (existingUser) {
      this.logger.warn("Registration attempted with existing email", {
        email: parsedData.data.email,
      });

      throw new ApiError(409, "User already exists", [
        {
          field: "email",
          message: "Email is already registered",
        },
      ]);
    }
    const normalizeUserEmail = parsedData.data.email.toLowerCase().trim();
    parsedData.data.email = normalizeUserEmail;
    const hashedPassword = await this.bcrypt.hashPassword(
      parsedData.data.password,
    );
    parsedData.data.password = hashedPassword;
    const user = await userModel.create(parsedData.data);

    this.logger.info("User registered successfully", {
      userId: String(user._id),
      email: user.email,
    });

    //sign tokens
    const verifyToken = this.jwt.signAccessToken(
      { userId: user._id, email: user.email },
      "1d",
    );
    const appUrl = this.envService.get("APP_URL");
    const verificationLink = `${appUrl}/api/v1/auth/verify-email?token=${verifyToken}`;

    await addSendEmailJob({
      type: "verification-mail",
      to: user.email,
      subject: "Verify your email",
      payload: {
        name: user.name,
        verificationLink,
      },
    });

    ResponseHandeller.created(res, "User registered successfully", {
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  });

  public verifyEmail = asyncHandeller(async (req: Request, res: Response) => {
    const token = req.query.token as string | undefined;
    if (!token) {
      throw new ApiError(400, "Verification token is required", [
        {
          field: "token",
          message: "Token query parameter is missing",
        },
      ]);
    }

    const payload = this.jwt.verifyAccessToken(token);
    const userId = (payload as JwtPayload).userId;
    const userModel = this.db.getModel("User");
    const user = await userModel.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found", [
        {
          field: "token",
          message: "Invalid token - user does not exist",
        },
      ]);
    }
    if (user.isEmailVerified) {
      throw new ApiError(400, "Email is already verified", [
        {
          field: "token",
          message: "Email for this user is already verified",
        },
      ]);
    }

    user.isEmailVerified = true;
    await user.save();
    this.logger.info("Email verified successfully", {
      userId: String(user._id),
      email: user.email,
    });
    ResponseHandeller.success(res, "Email verified successfully", {
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
    });
  });

  public login = asyncHandeller(async (req: Request, res: Response) => {
    const parsedData = loginSchema.safeParse(req.body);
    if (!parsedData.success) {
      throw new ApiError(
        400,
        "Validation failed",
        parsedData.error.issues.map((issue) => ({
          field: issue.path.join(".") || "root",
          message: issue.message,
        })),
      );
    }

    const userModel = this.db.getModel("User");
    const normalizeUserEmail = parsedData.data.email.toLowerCase().trim();
    parsedData.data.email = normalizeUserEmail;
    const user = await userModel.findOne({ email: parsedData.data.email });

    if (!user) {
      this.logger.warn("Login attempted with non-existent email", {
        email: parsedData.data.email,
      });
      throw new ApiError(404, "User not found", [
        {
          field: "email",
          message: "No user found with this email",
        },
      ]);
    }
    const isPasswordValid = await this.bcrypt.comparePassword(
      parsedData.data.password,
      user.password,
    );
    if (!isPasswordValid) {
      this.logger.warn("Login attempted with invalid password", {
        email: parsedData.data.email,
      });
      throw new ApiError(401, "Invalid credentials", [
        {
          field: "password",
          message: "Incorrect password",
        },
      ]);
    }
    if (!user.isEmailVerified) {
      this.logger.warn("Login attempted with unverified email", {
        email: parsedData.data.email,
      });
      throw new ApiError(403, "Email not verified", [
        {
          field: "email",
          message: "Please verify your email before logging in",
        },
      ]);
    }

    if (user.twoFactorEnabled) {
      if (!parsedData.data.twoFactorCode) {
        this.logger.warn("Login attempted without two-factor code", {
          userId: String(user._id),
          email: user.email,
        });

        throw new ApiError(400, "Two-factor code is required", [
          {
            field: "twoFactorCode",
            message: "Two-factor code is missing",
          },
        ]);
      }
      if (!user.twoFactorSecret) {
        this.logger.error(
          "Two-factor authentication enabled but no secret found for user",
          { userId: String(user._id) },
        );
        throw new ApiError(500, "Two-factor authentication error", [
          {
            field: "twoFactorCode",
            message: "Two-factor authentication is enabled but no secret found",
          },
        ]);
      }

      this.twoFactorAuthService.assertValid2FACode(
        parsedData.data.twoFactorCode,
        user.twoFactorSecret,
      );
    }

    const access_token = this.jwt.signAccessToken(
      {
        userId: user._id,
        email: user.email,
        role: user.role,
        tokenVersion: user.tokenVersion,
      },
      "30m",
    );
    const refresh_token = this.jwt.signRefreshToken(
      {
        userId: user._id,
        email: user.email,
        role: user.role,
        tokenVersion: user.tokenVersion,
      },
      "7d",
    );
    const refreshCookieOptions = this.getRefreshCookieOptions();

    res.cookie("refresh_token", refresh_token, refreshCookieOptions);

    ResponseHandeller.login(res, "Login successful", {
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

  public resendVerificationEmail = asyncHandeller(
    async (req: Request, res: Response) => {
      const email = req.body.email as string | undefined;
      if (!email) {
        throw new ApiError(400, "Email is required", [
          {
            field: "email",
            message: "Email field is missing in request body",
          },
        ]);
      }
      const normalizeUserEmail = email.toLowerCase().trim();
      const userModel = this.db.getModel("User");
      const user = await userModel.findOne({ email: normalizeUserEmail });
      if (!user) {
        this.logger.warn(
          "Resend verification attempted with non-existent email",
          {
            email: normalizeUserEmail,
          },
        );
        throw new ApiError(404, "User not found", [
          {
            field: "email",
            message: "No user found with this email",
          },
        ]);
      }
      if (user.isEmailVerified) {
        this.logger.warn(
          "Resend verification attempted for already verified email",
          {
            email: normalizeUserEmail,
          },
        );
        throw new ApiError(400, "Email is already verified", [
          {
            field: "email",
            message: "This email is already verified",
          },
        ]);
      }
      const verifyToken = this.jwt.signAccessToken(
        { userId: user._id, email: user.email },
        "1d",
      );
      const appUrl = this.envService.get("APP_URL");
      const verificationLink = `${appUrl}/api/v1/auth/verify-email?token=${verifyToken}`;
      await addSendEmailJob({
        type: "verification-mail",
        to: user.email,
        subject: "Verify your email",
        payload: {
          name: user.name,
          verificationLink,
        },
      });
      this.logger.info("Verification email resent successfully", {
        userId: String(user._id),
        email: user.email,
      });
      ResponseHandeller.success(res, "Verification email resent successfully", {
        userId: String(user._id),
        email: user.email,
      });
    },
  );

  public refreshHandeller = asyncHandeller(
    async (req: Request, res: Response) => {
      const refreshToken = req.cookies.refresh_token;
      if (!refreshToken) {
        throw new ApiError(401, "Refresh token is missing");
      }
      let payload: JwtPayload;
      payload = this.jwt.verifyRefreshToken(refreshToken) as JwtPayload;
      const userId = payload.userId;
      const userModel = this.db.getModel("User");
      const user = await userModel.findById(userId);
      if (!user) {
        throw new ApiError(404, "User not found");
      }
      if (payload.tokenVersion !== user.tokenVersion) {
        throw new ApiError(401, "Invalid refresh token");
      }
      const newAccessToken = this.jwt.signAccessToken(
        {
          userId: user._id,
          email: user.email,
          role: user.role,
          tokenVersion: user.tokenVersion,
        },
        "30m",
      );
      const newRefreshToken = this.jwt.signRefreshToken(
        {
          userId: user._id,
          email: user.email,
          role: user.role,
          tokenVersion: user.tokenVersion,
        },
        "7d",
      );
      const refreshCookieOptions = this.getRefreshCookieOptions();

      res.cookie("refresh_token", newRefreshToken, refreshCookieOptions);

      ResponseHandeller.refresh(res, "Token refreshed successfully", {
        access_token: newAccessToken,
        user: {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role,
          isEmailVerified: user.isEmailVerified,
          twoFactorEnabled: user.twoFactorEnabled,
        },
      });
    },
  );

  public logout = asyncHandeller(async (req: Request, res: Response) => {
    const refreshToken = req.cookies.refresh_token;
    if (!refreshToken) {
      throw new ApiError(401, "Refresh token is missing");
    }
    let payload: JwtPayload;
    payload = this.jwt.verifyRefreshToken(refreshToken) as JwtPayload;
    const userId = payload.userId;
    const userModel = this.db.getModel("User");
    const user = await userModel.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found");
    }
    user.tokenVersion += 1;
    await user.save();
    res.clearCookie("refresh_token", {
      ...this.getRefreshCookieOptions(),
      path: "/",
    });
    ResponseHandeller.logout(res);
  });

  public forgotPassword = asyncHandeller(
    async (req: Request, res: Response) => {
      const parsedData = forgotPasswordSchema.safeParse(req.body);
      if (!parsedData.success) {
        throw new ApiError(
          400,
          "Validation failed",
          parsedData.error.issues.map((issue) => ({
            field: issue.path.join(".") || "root",
            message: issue.message,
          })),
        );
      }
      const normalizeUserEmail = parsedData.data.email.toLowerCase().trim();
      const userModel = this.db.getModel("User");
      const user = await userModel.findOne({ email: normalizeUserEmail });
      if (!user) {
        this.logger.warn("Forgot password attempted with non-existent email", {
          email: normalizeUserEmail,
        });
        throw new ApiError(
          404,
          "if this email is registered, you will receive a password reset email",
          [],
        );
      }
      const resetToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");
      user.resetPasswordToken = tokenHash;
      user.resetPasswordExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
      await user.save();
      const resetLink = `${this.envService.get("APP_URL")}/api/v1/auth/reset-password?token=${resetToken}&email=${user.email}`;
      await addSendEmailJob({
        type: "password-reset",
        to: user.email,
        subject: "Reset your password",
        payload: {
          name: user.name,
          resetLink,
        },
      });
      this.logger.info("Password reset email sent", {
        userId: String(user._id),
        email: user.email,
      });
      ResponseHandeller.success(
        res,
        "if this email is registered, you will receive a password reset email",
        {},
      );
    },
  );

  public resetPassword = asyncHandeller(async (req: Request, res: Response) => {
    const requestBody = req.body as {
      token?: string;
      email?: string;
      newPassword?: string;
    };
    const requestQuery = req.query as { token?: string; email?: string };

    const parsedData = resetPasswordSchema.safeParse({
      token: requestBody.token ?? requestQuery.token,
      email: requestBody.email ?? requestQuery.email,
      newPassword: requestBody.newPassword,
    });

    if (!parsedData.success) {
      throw new ApiError(
        400,
        "Validation failed",
        parsedData.error.issues.map((issue) => ({
          field: issue.path.join(".") || "root",
          message: issue.message,
        })),
      );
    }
    const tokenHash = crypto
      .createHash("sha256")
      .update(parsedData.data.token)
      .digest("hex");
    const userModel = this.db.getModel("User");
    const normalizeUserEmail = parsedData.data.email.toLowerCase().trim();
    const user = await userModel.findOne({
      email: normalizeUserEmail,
      resetPasswordToken: tokenHash,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      throw new ApiError(400, "Invalid or expired reset token", []);
    }

    user.password = await this.bcrypt.hashPassword(parsedData.data.newPassword);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    user.tokenVersion += 1;
    await user.save();

    this.logger.info("Password reset successful", {
      userId: String(user._id),
      email: user.email,
    });

    ResponseHandeller.success(res, "Password reset successful");
  });
}

export const authController = AuthController.getInstance();
