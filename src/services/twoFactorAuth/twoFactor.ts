import { OTP } from "otplib";
import QRCode from "qrcode";

import { LoggerService } from "../logger-service/logger";
import { ApiError } from "../../utils/handellers/apiError";

import type { TwoFactorSecretResult } from "../../types/types";

export class TwoFactorAuthService {
  private static instance: TwoFactorAuthService;
  private readonly logger = LoggerService.getInstance().withService(
    "two-factor-auth-service",
  );
  private readonly issuer = "AuthV1APP";
  private readonly otp = new OTP({ strategy: "totp" });

  private constructor() {
    this.logger.info("Two-factor auth service initialized");
  }

  public static getInstance(): TwoFactorAuthService {
    if (!TwoFactorAuthService.instance) {
      TwoFactorAuthService.instance = new TwoFactorAuthService();
    }

    return TwoFactorAuthService.instance;
  }

  private generateSecret(): string {
    return this.otp.generateSecret();
  }

  public async generate2FASecret(
    userEmail: string,
  ): Promise<TwoFactorSecretResult> {
    const secret = this.generateSecret();
    const otpauthUrl = this.otp.generateURI({
      issuer: this.issuer,
      label: userEmail,
      secret,
    });
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl);

    this.logger.info("Generated two-factor secret", {
      email: userEmail,
    });

    return {
      secret,
      otpauthUrl,
      qrCodeDataUrl,
    };
  }

  public verify2FACode(token: string, secret: string): boolean {
    return this.otp.verifySync({
      token,
      secret,
    }).valid;
  }

  public assertValid2FACode(token: string, secret: string): void {
    const isValid = this.verify2FACode(token, secret);

    if (!isValid) {
      this.logger.warn("Invalid two-factor authentication code");
      throw new ApiError(400, "Invalid two-factor authentication code", [
        {
          field: "twoFactorCode",
          message: "The provided 2FA code is invalid or expired",
        },
      ]);
    }
  }
}

export const twoFactorAuthService = TwoFactorAuthService.getInstance();
