import type { NextFunction, Request, Response } from "express";

export type EnvSchema = {
  PORT: number;
  JWT_SECRET_ACESS: string;
  JWT_SECRET_REFRESH: string;
  DATABASE_URL: string;
  BCRYPT_SALT_ROUNDS: number;
  NODE_ENV: "development" | "production" | "test";
};

export type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<unknown>;
