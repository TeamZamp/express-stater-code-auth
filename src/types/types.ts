import type { NextFunction, Request, Response } from "express";

export type EnvSchema = {
  PORT: number;
  APP_URL: string;
  JWT_SECRET_ACESS: string;
  JWT_SECRET_REFRESH: string;
  DATABASE_URL: string;
  BCRYPT_SALT_ROUNDS: number;
  SMTP_KEY: string;
  SMTP_USER: string;
  SMTP_HOST: string;
  SMTP_SECURE: boolean;
  SMTP_PORT: number;
  SMTP_USER_FROM: string;
  REDIS_URL: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_CALLBACK_URL: string;
  NODE_ENV: "development" | "production" | "test";
};

export type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<unknown>;

export type AuthenticatedUser = {
  userId: string;
  email: string;
  role?: string;
  tokenVersion?: number;
};

export type TwoFactorSecretResult = {
  secret: string;
  otpauthUrl: string;
  qrCodeDataUrl: string;
};
