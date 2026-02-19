import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/errors";

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code || "ERROR",
        message: err.message,
      },
    });
  }

  // Handle Prisma errors
  if (err.name === "PrismaClientValidationError" || err.message.includes("Invalid uuid")) {
    return res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: err.message || "Invalid UUID format",
      },
    });
  }

  // Unknown error
  console.error("Unexpected error:", err);
  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: err.message || "An unexpected error occurred",
    },
  });
};
