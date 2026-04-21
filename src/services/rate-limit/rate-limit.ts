import { LoggerService } from "../logger-service/logger";
import { rateLimit } from "express-rate-limit";
export class RateLimitService {
  private readonly logger =
    LoggerService.getInstance().withService("RateLimitService");
  private static instance: RateLimitService;

  public static getInstance(): RateLimitService {
    if (!RateLimitService.instance) {
      RateLimitService.instance = new RateLimitService();
    }
    return RateLimitService.instance;
  }

  // hardcoded limits for for auth routes to prevent brute force queues flooding
  private readonly authRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    handler: (req, res) => {
      this.logger.info(`Rate limit exceeded for IP: ${req.ip} on auth route`, {
        ip: req.ip,
      });
      res.status(429).json({
        success: false,
        message: `Too many requests from this IP. Please try again later. ${req.ip}`,
        retryAfter: "15 minutes",
      });
    },
  });

  private readonly generalRateLimit = rateLimit({
    windowMs: 60 * 1000,
    max: 100,
    handler: (req, res) => {
      this.logger.info(
        `Rate limit exceeded for IP: ${req.ip} on general route`,
        {
          ip: req.ip,
        },
      );
      res.status(429).json({
        success: false,
        message: `Too many requests from this IP. Please try again later. ${req.ip}`,
        retryAfter: "1 minute",
      });
    },
  });

  public getAuthRateLimit(): any {
    return this.authRateLimit;
  }

  public getGeneralRateLimit(): any {
    return this.generalRateLimit;
  }
}
