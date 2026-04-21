import { z } from "zod";

import type { EnvSchema } from "../../types/types";
import { ApiError } from "../../utils/handellers/apiError";
import { LoggerService } from "../logger-service/logger";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  APP_URL: z.string().url().default("http://localhost:3000"),
  JWT_SECRET_ACESS: z.string().min(1, "JWT_SECRET_ACESS is required"),
  JWT_SECRET_REFRESH: z.string().min(1, "JWT_SECRET_REFRESH is required"),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().positive().default(10),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  REDIS_URL: z.string().min(1, "REDIS_URL is required"),
  SMTP_KEY: z.string().min(1, "SMTP_KEY is required"),
  SMTP_USER: z.string().min(1, "SMTP_USER is required"),
  SMTP_HOST: z.string().min(1, "SMTP_HOST is required"),
  SMTP_SECURE: z.boolean().default(false),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  GOOGLE_CLIENT_ID: z.string().min(1, "GOOGLE_CLIENT_ID is required"),
  GOOGLE_CLIENT_SECRET: z.string().min(1, "GOOGLE_CLIENT_SECRET is required"),
  GOOGLE_CALLBACK_URL: z.string().min(1, "GOOGLE_CALLBACK_URL is required"),
  SMTP_USER_FROM: z.string().min(1, "SMTP_USER_FROM is required"),

  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
});

export class EnvironmentService {
  private static instance: EnvironmentService;
  private readonly env: EnvSchema;
  private readonly logger = LoggerService.getInstance();

  private constructor() {
    const parsedEnv = envSchema.safeParse({
      PORT: process.env.PORT,
      APP_URL: process.env.APP_URL,
      JWT_SECRET_ACESS: process.env.JWT_SECRET_ACESS,
      JWT_SECRET_REFRESH: process.env.JWT_SECRET_REFRESH,
      DATABASE_URL: process.env.DATABASE_URL,
      BCRYPT_SALT_ROUNDS: process.env.BCRYPT_SALT_ROUNDS,
      NODE_ENV: process.env.NODE_ENV,
      SMTP_KEY: process.env.SMTP_KEY,
      SMTP_USER: process.env.SMTP_USER,
      SMTP_HOST: process.env.SMTP_HOST,
      SMTP_PORT: process.env.SMTP_PORT,
      SMTP_SECURE: process.env.SMTP_SECURE === "true",
      SMTP_USER_FROM: process.env.SMTP_USER_FROM,
      REDIS_URL: process.env.REDIS_URL,
      GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
      GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL,
    });

    if (!parsedEnv.success) {
      const errors = parsedEnv.error.issues.map((issue) => ({
        field: issue.path.join(".") || "env",
        message: issue.message,
      }));

      this.logger.error("Environment validation failed", { errors });
      throw new ApiError(500, "Invalid environment configuration", errors);
    }

    this.env = parsedEnv.data;

    this.logger.info("Environment variables loaded", {
      nodeEnv: this.env.NODE_ENV,
      port: this.env.PORT,
      frontendUrl: this.env.APP_URL,
    });
  }

  public static getInstance(): EnvironmentService {
    if (!EnvironmentService.instance) {
      EnvironmentService.instance = new EnvironmentService();
    }

    return EnvironmentService.instance;
  }

  public get<K extends keyof EnvSchema>(key: K): EnvSchema[K] {
    return this.env[key];
  }
}
