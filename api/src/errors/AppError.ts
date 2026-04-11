/**
 * Custom application error classes.
 * Each maps to a specific HTTP status code and machine-readable error code.
 */

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: any;
  public readonly isOperational: boolean;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: any,
    isOperational = true,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

// ---------------------------------------------------------------------------
// 400 — Bad Request
// ---------------------------------------------------------------------------
export class ValidationError extends AppError {
  constructor(message = "Validation failed", details?: any) {
    super(400, "VALIDATION_ERROR", message, details);
  }
}

// ---------------------------------------------------------------------------
// 401 — Unauthorized
// ---------------------------------------------------------------------------
export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required", code = "AUTH_REQUIRED") {
    super(401, code, message);
  }
}

export class InvalidTokenError extends UnauthorizedError {
  constructor() {
    super("Invalid or expired token");
    (this as any).code = "AUTH_INVALID_TOKEN";
  }
}

export class InvalidCredentialsError extends UnauthorizedError {
  constructor() {
    super("Invalid email or password");
    (this as any).code = "AUTH_INVALID_CREDENTIALS";
  }
}

// ---------------------------------------------------------------------------
// 403 — Forbidden
// ---------------------------------------------------------------------------
export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action") {
    super(403, "FORBIDDEN", message);
  }
}

export class InsufficientRoleError extends ForbiddenError {
  constructor(requiredRole: string) {
    super(`This action requires at least '${requiredRole}' role`);
    (this as any).code = "INSUFFICIENT_ROLE";
  }
}

export class AccountSuspendedError extends ForbiddenError {
  constructor() {
    super("Your account has been suspended");
    (this as any).code = "ACCOUNT_SUSPENDED";
  }
}

// ---------------------------------------------------------------------------
// 404 — Not Found
// ---------------------------------------------------------------------------
export class NotFoundError extends AppError {
  constructor(resource = "Resource") {
    super(404, "NOT_FOUND", `${resource} not found`);
  }
}

// ---------------------------------------------------------------------------
// 409 — Conflict
// ---------------------------------------------------------------------------
export class ConflictError extends AppError {
  constructor(message = "Resource already exists") {
    super(409, "CONFLICT", message);
  }
}

// ---------------------------------------------------------------------------
// 429 — Rate Limit
// ---------------------------------------------------------------------------
export class RateLimitError extends AppError {
  constructor(retryAfterSeconds?: number) {
    super(429, "RATE_LIMIT_EXCEEDED", "Too many requests. Please try again later.", {
      retryAfter: retryAfterSeconds,
    });
  }
}

// ---------------------------------------------------------------------------
// 502 — Bad Gateway (upstream failures)
// ---------------------------------------------------------------------------
export class SolanaError extends AppError {
  constructor(message = "Solana RPC request failed") {
    super(502, "SOLANA_ERROR", message);
  }
}
