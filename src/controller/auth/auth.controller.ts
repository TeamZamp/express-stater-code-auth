import type { Request, Response } from "express";
import type { JwtPayload } from "jsonwebtoken";

import { registerSchema, loginSchema } from "../../types/zod/auth.schema";
import { DatabaseService } from "../../services/db-service/db";
import { LoggerService } from "../../services/logger-service/logger";
import { asyncHandeller } from "../../utils/handellers/asyncHandeller";
import { ApiError } from "../../utils/handellers/apiError";
import { ResponseHandeller } from "../../utils/handellers/responseHandeller";
import { BcryptService } from "../../utils/bcrypt/hash";
import { addSendEmailJob } from "../../queues/sendEmail";
import { JWTService } from "../../services/jwt/jwtService";
import { EnvironmentService } from "../../services/config-service/environment";

export class AuthController {
  private readonly logger: LoggerService;
  private readonly db: DatabaseService;
  private readonly bcrypt: BcryptService;
  private readonly jwt: JWTService;
  private readonly envService: EnvironmentService;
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
    jwt: JWTService = JWTService.getInstance(),
    envService: EnvironmentService = EnvironmentService.getInstance(),
  ) {
    this.logger = logger;
    this.db = db;
    this.bcrypt = bcrypt;
    this.jwt = jwt;
    this.envService = envService;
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
    const normalizeUserEmail = parsedData.data.email.toLowerCase().trim();
    parsedData.data.email = normalizeUserEmail;
    const hashedPassword = await this.bcrypt.hashPassword(
      parsedData.data.password,
    );
    parsedData.data.password = hashedPassword;
    const user = await userModel.create(parsedData.data);

    this.logger.info("User registered successfully", {
      userId: String(user._id),
      email: user.email,
    });

    //sign tokens
    const verifyToken = this.jwt.signAccessToken(
      { userId: user._id, email: user.email },
      "1d",
    );
    const appUrl = this.envService.get("FRONTEND_URL");
    const verificationLink = `${appUrl}/api/v1/auth/verify-email?token=${verifyToken}`;

    await addSendEmailJob({
      type: "verification-mail",
      to: user.email,
      subject: "Verify your email",
      payload: {
        name: user.name,
        verificationLink,
      },
    });

    ResponseHandeller.created(res, "User registered successfully", {
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  });

  public verifyEmail = asyncHandeller(async (req: Request, res: Response) => {
    const token = req.query.token as string | undefined;
    if (!token) {
      throw new ApiError(400, "Verification token is required", [
        {
          field: "token",
          message: "Token query parameter is missing",
        },
      ]);
    }

    const payload = this.jwt.verifyAccessToken(token);
    const userId = (payload as JwtPayload).userId;
    const userModel = this.db.getModel("User");
    const user = await userModel.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found", [
        {
          field: "token",
          message: "Invalid token - user does not exist",
        },
      ]);
    }
    if (user.isEmailVerified) {
      throw new ApiError(400, "Email is already verified", [
        {
          field: "token",
          message: "Email for this user is already verified",
        },
      ]);
    }

    user.isEmailVerified = true;
    await user.save();
    this.logger.info("Email verified successfully", {
      userId: String(user._id),
      email: user.email,
    });
    ResponseHandeller.success(res, "Email verified successfully", {
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
    });
  });

  public login = asyncHandeller(async (req: Request, res: Response) => {
    const parsedData = loginSchema.safeParse(req.body);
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

    const userModel = this.db.getModel("User");
    const normalizeUserEmail = parsedData.data.email.toLowerCase().trim();
    parsedData.data.email = normalizeUserEmail;
    const user = await userModel.findOne({ email: parsedData.data.email });

    if (!user) {
      this.logger.warn("Login attempted with non-existent email", {
        email: parsedData.data.email,
      });
      throw new ApiError(404, "User not found", [
        {
          field: "email",
          message: "No user found with this email",
        },
      ]);
    }
    const isPasswordValid = await this.bcrypt.comparePassword(
      parsedData.data.password,
      user.password,
    );
    if (!isPasswordValid) {
      this.logger.warn("Login attempted with invalid password", {
        email: parsedData.data.email,
      });
      throw new ApiError(401, "Invalid credentials", [
        {
          field: "password",
          message: "Incorrect password",
        },
      ]);
    }
    if (!user.isEmailVerified) {
      this.logger.warn("Login attempted with unverified email", {
        email: parsedData.data.email,
      });
      throw new ApiError(403, "Email not verified", [
        {
          field: "email",
          message: "Please verify your email before logging in",
        },
      ]);
    }
    const token = this.jwt.signAccessToken(
      { userId: user._id, email: user.email },
      "7d",
    );
    ResponseHandeller.success(res, "Login successful", { token });
  });

  public resendVerificationEmail = asyncHandeller(
    async (req: Request, res: Response) => {
      const email = req.body.email as string | undefined;
      if (!email) {
        throw new ApiError(400, "Email is required", [
          {
            field: "email",
            message: "Email field is missing in request body",
          },
        ]);
      }
      const normalizeUserEmail = email.toLowerCase().trim();
      const userModel = this.db.getModel("User");
      const user = await userModel.findOne({ email: normalizeUserEmail });
      if (!user) {
        this.logger.warn(
          "Resend verification attempted with non-existent email",
          {
            email: normalizeUserEmail,
          },
        );
        throw new ApiError(404, "User not found", [
          {
            field: "email",
            message: "No user found with this email",
          },
        ]);
      }
      if (user.isEmailVerified) {
        this.logger.warn(
          "Resend verification attempted for already verified email",
          {
            email: normalizeUserEmail,
          },
        );
        throw new ApiError(400, "Email is already verified", [
          {
            field: "email",
            message: "This email is already verified",
          },
        ]);
      }
      const verifyToken = this.jwt.signAccessToken(
        { userId: user._id, email: user.email },
        "1d",
      );
      const appUrl = this.envService.get("FRONTEND_URL");
      const verificationLink = `${appUrl}/api/v1/auth/verify-email?token=${verifyToken}`;
      await addSendEmailJob({
        type: "verification-mail",
        to: user.email,
        subject: "Verify your email",
        payload: {
          name: user.name,
          verificationLink,
        },
      });
      this.logger.info("Verification email resent successfully", {
        userId: String(user._id),
        email: user.email,
      });
      ResponseHandeller.success(res, "Verification email resent successfully", {
        userId: String(user._id),
        email: user.email,
      });
    },
  );
}

export const authController = AuthController.getInstance();
