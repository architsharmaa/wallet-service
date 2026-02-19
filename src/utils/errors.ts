export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(400, message, "VALIDATION_ERROR");
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(404, `${resource} not found`, "NOT_FOUND");
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, message, "CONFLICT");
  }
}

export class InsufficientBalanceError extends AppError {
  constructor() {
    super(400, "Insufficient balance", "INSUFFICIENT_BALANCE");
  }
}

export class IdempotencyKeyMissingError extends AppError {
  constructor() {
    super(400, "Idempotency-Key header is required", "IDEMPOTENCY_KEY_MISSING");
  }
}
