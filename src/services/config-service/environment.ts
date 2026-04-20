import { z } from "zod";

import type { EnvSchema } from "../../types/types";
import { LoggerService } from "../logger-service/logger";
import { ApiError } from "../../utils/handellers/errorHandeller";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  JWT_SECRET_ACESS: z.string().min(1, "JWT_SECRET_ACESS is required"),
  JWT_SECRET_REFRESH: z.string().min(1, "JWT_SECRET_REFRESH is required"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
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
      JWT_SECRET_ACESS: process.env.JWT_SECRET_ACESS,
      JWT_SECRET_REFRESH: process.env.JWT_SECRET_REFRESH,
      DATABASE_URL: process.env.DATABASE_URL,
      NODE_ENV: process.env.NODE_ENV,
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
