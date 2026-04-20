import type { Response } from "express";

type SuccessResponse<T> = {
  success: true;
  message: string;
  data?: T;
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
}

export { ResponseHandeller as ResponseHandler };
