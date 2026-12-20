
import type { ErrorRequestHandler } from "express";
import { AppError } from "../utils/app-error.js";
import { env } from "../config/env.js";

export const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next
) => {
  const appError =
    error instanceof AppError
      ? error
      : new AppError("Internal server error", 500);

  const response: {
    success: boolean;
    status: string;
    message: string;
    stack?: string;
  } = {
    success: false,
    status: appError.status,
    message: appError.isOperational
      ? appError.message
      : "Something went wrong",
  };

  if (env.NODE_ENV === "development" && error instanceof Error) {
    response.stack = error.stack;
  }

  res.status(appError.statusCode).json(response);
};
