import type { RequestHandler } from "express";
import type { AsyncRequestHandler } from "../../types/types";

export const asyncHandeller = (fn: AsyncRequestHandler): RequestHandler => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

export { asyncHandeller as asyncHandler };
