import mongoose from "mongoose";

import { dbModels, type DbModelName } from "../../db";
import { EnvironmentService } from "../config-service/environment";
import { LoggerService } from "../logger-service/logger";

export class DatabaseService {
  private static instance: DatabaseService;
  private readonly databaseUrl: string;
  private readonly logger = LoggerService.getInstance();

  private constructor() {
    this.databaseUrl = EnvironmentService.getInstance().get("DATABASE_URL");
  }

  public static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }

    return DatabaseService.instance;
  }

  public async connect(): Promise<void> {
    try {
      await mongoose.connect(this.databaseUrl);
      this.logger.info("Database connected successfully");
    } catch (error) {
      this.logger.error("Database connection failed", {
        error: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }

  public getModel<TModelName extends DbModelName>(
    modelName: TModelName,
  ): (typeof dbModels)[TModelName] {
    return dbModels[modelName];
  }
}
