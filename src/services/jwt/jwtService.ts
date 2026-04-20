import jwt, {
  type JwtPayload,
  type Secret,
  type SignOptions,
} from "jsonwebtoken";

import { EnvironmentService } from "../config-service/environment";
import { LoggerService } from "../logger-service/logger";
import { ApiError } from "../../utils/handellers/apiError";

type TokenPayload = JwtPayload | string;

export class JWTService {
  private static instance: JWTService;
  private readonly logger =
    LoggerService.getInstance().withService("jwt-service");
  private readonly envService = EnvironmentService.getInstance();
  private readonly jwtSecretAccess: Secret;
  private readonly jwtSecretRefresh: Secret;

  private constructor() {
    this.jwtSecretAccess = this.envService.get("JWT_SECRET_ACESS");
    this.jwtSecretRefresh = this.envService.get("JWT_SECRET_REFRESH");
  }

  public static getInstance(): JWTService {
    if (!JWTService.instance) {
      JWTService.instance = new JWTService();
    }

    return JWTService.instance;
  }

  public signAccessToken(
    payload: object,
    expiresIn: SignOptions["expiresIn"] = "15m",
  ): string {
    return jwt.sign(payload, this.jwtSecretAccess, { expiresIn });
  }

  public signRefreshToken(
    payload: object,
    expiresIn: SignOptions["expiresIn"] = "7d",
  ): string {
    return jwt.sign(payload, this.jwtSecretRefresh, { expiresIn });
  }

  public verifyAccessToken(token: string): TokenPayload {
    try {
      return jwt.verify(token, this.jwtSecretAccess);
    } catch (error) {
      this.logger.warn("Invalid access token", {
        error: error instanceof Error ? error.message : "Unknown error",
      });

      throw new ApiError(401, "Invalid or expired access token");
    }
  }

  public verifyRefreshToken(token: string): TokenPayload {
    try {
      return jwt.verify(token, this.jwtSecretRefresh);
    } catch (error) {
      this.logger.warn("Invalid refresh token", {
        error: error instanceof Error ? error.message : "Unknown error",
      });

      throw new ApiError(401, "Invalid or expired refresh token");
    }
  }

  public decodeToken(token: string): JwtPayload | string | null {
    return jwt.verify(token, this.jwtSecretAccess);
  }
}

export const jwtService = JWTService.getInstance();
