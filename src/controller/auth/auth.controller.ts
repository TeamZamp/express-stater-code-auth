import type { Request, Response } from "express";

import { registerSchema } from "../../types/zod/auth.schema";
import { DatabaseService } from "../../services/db-service/db";
import { LoggerService } from "../../services/logger-service/logger";
import { asyncHandeller } from "../../utils/handellers/asyncHandeller";
import { ApiError } from "../../utils/handellers/apiError";
import { ResponseHandeller } from "../../utils/handellers/responseHandeller";
import { BcryptService } from "../../utils/bcrypt/hash";

export class AuthController {
  private readonly logger: LoggerService;
  private readonly db: DatabaseService;
  private readonly bcrypt: BcryptService;
  private static instance: AuthController;

  public static getInstance(): AuthController {
    if (!AuthController.instance) {
      AuthController.instance = new AuthController();
    }
    return AuthController.instance;
  }

  constructor(
    logger: LoggerService = LoggerService.getInstance(),
    db: DatabaseService = DatabaseService.getInstance(),
    bcrypt: BcryptService = BcryptService.getInstance(),
  ) {
    this.logger = logger;
    this.db = db;
    this.bcrypt = bcrypt;
  }

  public register = asyncHandeller(async (req: Request, res: Response) => {
    const userModel = this.db.getModel("User");

    const parsedData = registerSchema.safeParse(req.body);

    if (!parsedData.success) {
      throw new ApiError(
        400,
        "Validation failed",
        parsedData.error.issues.map((issue) => ({
          field: issue.path.join(".") || "root",
          message: issue.message,
        })),
      );
    }

    const existingUser = await userModel.findOne({
      email: parsedData.data.email,
    });

    if (existingUser) {
      this.logger.warn("Registration attempted with existing email", {
        email: parsedData.data.email,
      });

      throw new ApiError(409, "User already exists", [
        {
          field: "email",
          message: "Email is already registered",
        },
      ]);
    }

    const hashedPassword = await this.bcrypt.hashPassword(
      parsedData.data.password,
    );
    parsedData.data.password = hashedPassword;
    const user = await userModel.create(parsedData.data);

    this.logger.info("User registered successfully", {
      userId: String(user._id),
      email: user.email,
    });

    //send verification email here using EmailService
    const verificationLink = `${req.protocol}://${req.get("host")}/auth/verify-email`;
    ResponseHandeller.created(res, "User registered successfully", {
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  });
}

export const authController = AuthController.getInstance();
