import winston from "winston";

type LogMeta = Record<string, unknown>;

class ScopedLoggerService {
  constructor(
    private readonly logger: winston.Logger,
    private readonly service: string,
  ) {}

  public info(message: string, meta?: LogMeta): void {
    this.logger.info(message, { service: this.service, ...meta });
  }

  public error(message: string, meta?: LogMeta): void {
    this.logger.error(message, { service: this.service, ...meta });
  }

  public warn(message: string, meta?: LogMeta): void {
    this.logger.warn(message, { service: this.service, ...meta });
  }

  public debug(message: string, meta?: LogMeta): void {
    this.logger.debug(message, { service: this.service, ...meta });
  }
}

export class LoggerService {
  private static instance: LoggerService;
  private readonly logger: winston.Logger;

  private constructor() {
    const isDevelopment = process.env.NODE_ENV !== "production";

    this.logger = winston.createLogger({
      level: isDevelopment ? "debug" : "info",
      defaultMeta: { service: "auth-service" },
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
      ),
      transports: [
        new winston.transports.Console({
          format: isDevelopment
            ? winston.format.combine(
                winston.format.colorize(),
                winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
                winston.format.printf(
                  ({ timestamp, level, message, ...meta }) =>
                    `${timestamp} ${level}: ${message}${
                      Object.keys(meta).length > 0
                        ? ` ${JSON.stringify(meta)}`
                        : ""
                    }`,
                ),
              )
            : undefined,
        }),
      ],
    });
  }

  public static getInstance(): LoggerService {
    if (!LoggerService.instance) {
      LoggerService.instance = new LoggerService();
    }

    return LoggerService.instance;
  }

  public info(message: string, meta?: LogMeta): void {
    this.logger.info(message, meta);
  }

  public error(message: string, meta?: LogMeta): void {
    this.logger.error(message, meta);
  }

  public warn(message: string, meta?: LogMeta): void {
    this.logger.warn(message, meta);
  }

  public debug(message: string, meta?: LogMeta): void {
    this.logger.debug(message, meta);
  }

  public withService(service: string): ScopedLoggerService {
    return new ScopedLoggerService(this.logger, service);
  }
}
