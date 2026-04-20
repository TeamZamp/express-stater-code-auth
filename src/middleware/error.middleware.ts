import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

import { LoggerService } from "../services/logger-service/logger";
import { ApiError, type ApiErrorField } from "../utils/handellers/apiError";

type ErrorResponse = {
  success: false;
  message: string;
  errors?: ApiErrorField[];
  stack?: string;
};

const mapZodError = (error: ZodError): ApiError => {
  const errors = error.issues.map((issue) => ({
    field: issue.path.join(".") || "root",
    message: issue.message,
  }));

  return new ApiError(400, "Validation failed", errors);
};

const normalizeError = (error: unknown): ApiError => {
  if (error instanceof ApiError) {
    return error;
  }

  if (error instanceof ZodError) {
    return mapZodError(error);
  }

  if (error instanceof Error) {
    return new ApiError(500, error.message || "Internal server error");
  }

  return new ApiError(500, "Internal server error");
};

export const errorHandeller = (
  error: unknown,
  req: Request,
  res: Response<ErrorResponse>,
  _next: NextFunction,
): void => {
  const logger = LoggerService.getInstance();
  const apiError = normalizeError(error);
  const isDevelopment = process.env.NODE_ENV === "development";

  logger.error("Request failed", {
    method: req.method,
    path: req.originalUrl,
    statusCode: apiError.statusCode,
    message: apiError.message,
    errors: apiError.errors,
    stack: error instanceof Error ? error.stack : undefined,
  });

  const responseBody: ErrorResponse = {
    success: false,
    message: apiError.message,
    errors: apiError.errors,
  };

  if (isDevelopment && error instanceof Error) {
    responseBody.stack = error.stack;
  }

  res.status(apiError.statusCode).json(responseBody);
};

export { errorHandeller as errorHandler };
