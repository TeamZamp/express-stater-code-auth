import Redis from "ioredis";

import { EnvironmentService } from "../config-service/environment";
import { LoggerService } from "../logger-service/logger";

export class RedisClientService {
  private static instance: RedisClientService;
  private readonly logger =
    LoggerService.getInstance().withService("redis-service");
  private readonly redisUrl: string;
  private readonly client: Redis;

  private constructor() {
    this.redisUrl = EnvironmentService.getInstance().get("REDIS_URL");
    this.client = new Redis(this.redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: null,
    });

    this.client.on("connect", () => {
      this.logger.info("Redis connection established");
    });

    this.client.on("ready", () => {
      this.logger.info("Redis client is ready");
    });

    this.client.on("error", (error) => {
      this.logger.error("Redis connection error", {
        error: error.message,
        stack: error.stack,
      });
    });

    this.client.on("close", () => {
      this.logger.warn("Redis connection closed");
    });

    //connect immediately to validate the connection and log any errors
    this.connect().catch((error) => {
      this.logger.error("Failed to connect to Redis", {
        error: error.message,
        stack: error.stack,
      });
    });
  }

  public static getInstance(): RedisClientService {
    if (!RedisClientService.instance) {
      RedisClientService.instance = new RedisClientService();
    }

    return RedisClientService.instance;
  }

  public async connect(): Promise<void> {
    if (this.client.status === "ready" || this.client.status === "connect") {
      return;
    }

    await this.client.connect();
  }

  public getClient(): Redis {
    return this.client;
  }

  public async disconnect(): Promise<void> {
    await this.client.quit();
    this.logger.info("Redis client disconnected");
  }
}

export const redisClient = RedisClientService.getInstance();
