import { Request, Response, NextFunction } from "express";
import { IdempotencyKeyMissingError } from "../utils/errors";

export const requireIdempotencyKey = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const idempotencyKey = req.headers["idempotency-key"] as string;

  if (!idempotencyKey || idempotencyKey.trim() === "") {
    throw new IdempotencyKeyMissingError();
  }

  req.idempotencyKey = idempotencyKey.trim();
  next();
};

declare global {
  namespace Express {
    interface Request {
      idempotencyKey?: string;
    }
  }
}
