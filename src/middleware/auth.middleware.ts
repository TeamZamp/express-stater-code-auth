import type { NextFunction, Request, Response } from "express";
import type { JwtPayload } from "jsonwebtoken";

import { LoggerService } from "../services/logger-service/logger";
import { jwtService, type JWTService } from "../services/jwt/jwtService";
import { ApiError } from "../utils/handellers/apiError";
import { DatabaseService } from "../services/db-service/db";

export class AuthMiddleware {
  private static instance: AuthMiddleware;
  private readonly logger =
    LoggerService.getInstance().withService("auth-middleware");
  private readonly jwtService: JWTService;

  private constructor(jwtServiceInstance: JWTService = jwtService) {
    this.jwtService = jwtServiceInstance;
  }

  public static getInstance(): AuthMiddleware {
    if (!AuthMiddleware.instance) {
      AuthMiddleware.instance = new AuthMiddleware();
    }

    return AuthMiddleware.instance;
  }

  private async validateUserFromPayload(payload: JwtPayload) {
    if (!payload.userId || !payload.email) {
      throw new ApiError(401, "Invalid token payload");
    }

    const userModel = DatabaseService.getInstance().getModel("User");
    const user = await userModel.findById(payload.userId).exec();

    if (!user) {
      throw new ApiError(401, "User not found");
    }

    if (
      payload.tokenVersion !== undefined &&
      user.tokenVersion !== payload.tokenVersion
    ) {
      throw new ApiError(401, "Token has been revoked");
    }

    if (payload.role && user.role !== payload.role) {
      throw new ApiError(401, "User role mismatch");
    }

    return user;
  }

  private attachUser(req: Request, payload: JwtPayload): void {
    req.user = {
      userId: String(payload.userId),
      email: String(payload.email),
      role: payload.role ? String(payload.role) : undefined,
      tokenVersion:
        typeof payload.tokenVersion === "number"
          ? payload.tokenVersion
          : undefined,
    };
  }

  public protect = async (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      next(new ApiError(401, "Authorization token is required"));
      return;
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      next(new ApiError(401, "Authorization token is required"));
      return;
    }

    try {
      const payload = this.jwtService.verifyAccessToken(token) as JwtPayload;
      await this.validateUserFromPayload(payload);
      this.attachUser(req, payload);

      next();
    } catch (error) {
      this.logger.warn("Authentication failed", {
        error: error instanceof Error ? error.message : "Unknown error",
      });

      next(
        error instanceof ApiError
          ? error
          : new ApiError(401, "Invalid or expired access token"),
      );
    }
  };

  public protectRefresh = async (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const refreshToken = req.cookies?.refresh_token;

    if (!refreshToken) {
      next(new ApiError(401, "Refresh token is required"));
      return;
    }

    try {
      const payload = this.jwtService.verifyRefreshToken(
        refreshToken,
      ) as JwtPayload;
      await this.validateUserFromPayload(payload);
      this.attachUser(req, payload);

      next();
    } catch (error) {
      this.logger.warn("Refresh authentication failed", {
        error: error instanceof Error ? error.message : "Unknown error",
      });

      next(
        error instanceof ApiError
          ? error
          : new ApiError(401, "Invalid or expired refresh token"),
      );
    }
  };

  public authorize =
    (...roles: string[]) =>
    (req: Request, _res: Response, next: NextFunction): void => {
      const user = req.user;

      if (!user) {
        next(new ApiError(401, "Unauthorized"));
        return;
      }

      if (roles.length > 0 && (!user.role || !roles.includes(user.role))) {
        next(new ApiError(403, "Forbidden"));
        return;
      }

      next();
    };
}

export const authMiddleware = AuthMiddleware.getInstance();
