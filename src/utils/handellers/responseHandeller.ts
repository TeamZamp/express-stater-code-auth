import type { Response } from "express";

type SuccessResponse<T> = {
  success: true;
  message: string;
  data?: T;
};

type AuthUserResponse = {
  id: string;
  name: string;
  email: string;
  role: string;
  isEmailVerified: boolean;
  twoFactorEnabled: boolean;
};

type AuthTokenResponse = {
  access_token: string;
  user: AuthUserResponse;
};

export class ResponseHandeller {
  public static success<T>(
    res: Response,
    message: string,
    data?: T,
    statusCode = 200,
  ): Response<SuccessResponse<T>> {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
    });
  }

  public static created<T>(
    res: Response,
    message: string,
    data?: T,
  ): Response<SuccessResponse<T>> {
    return ResponseHandeller.success(res, message, data, 201);
  }

  public static login(
    res: Response,
    message: string,
    data: AuthTokenResponse,
  ): Response<SuccessResponse<AuthTokenResponse>> {
    return ResponseHandeller.success(res, message, data);
  }

  public static refresh(
    res: Response,
    message: string,
    data: AuthTokenResponse,
  ): Response<SuccessResponse<AuthTokenResponse>> {
    return ResponseHandeller.success(res, message, data);
  }

  public static logout(
    res: Response,
    message = "Logged out successfully",
  ): Response<SuccessResponse<undefined>> {
    return ResponseHandeller.success(res, message);
  }
}

export { ResponseHandeller as ResponseHandler };
