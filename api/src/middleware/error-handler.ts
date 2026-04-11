/**
 * Centralized error handler — maps AppError and library errors to API responses.
 */
import { FastifyError, FastifyRequest, FastifyReply } from "fastify";
import { AppError } from "../errors";
import { error as apiError } from "../types/api";

/**
 * Global Fastify error handler.
 * Maps application errors, Prisma errors, and unknown errors to consistent JSON responses.
 */
export function errorHandler(
  err: FastifyError | AppError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
): void {
  const requestId = (request as any).requestId as string | undefined;

  // --- AppError (our custom errors) ---
  if (err instanceof AppError) {
    request.log.warn({
      err,
      requestId,
      statusCode: err.statusCode,
      code: err.code,
    });

    reply.status(err.statusCode).send({
      ...apiError(err.code, err.message, err.details),
      meta: { requestId, timestamp: new Date().toISOString() },
    });
    return;
  }

  // --- Fastify validation errors ---
  if ("validation" in err && (err as any).validation) {
    reply.status(400).send({
      ...apiError("VALIDATION_ERROR", "Request validation failed", (err as any).validation),
      meta: { requestId, timestamp: new Date().toISOString() },
    });
    return;
  }

  // --- Prisma errors ---
  if (err.constructor?.name === "PrismaClientKnownRequestError") {
    const prismaErr = err as any;
    if (prismaErr.code === "P2002") {
      // Unique constraint violation
      const field = prismaErr.meta?.target?.[0] || "field";
      reply.status(409).send({
        ...apiError("CONFLICT", `A record with this ${field} already exists`),
        meta: { requestId, timestamp: new Date().toISOString() },
      });
      return;
    }
    if (prismaErr.code === "P2025") {
      // Record not found
      reply.status(404).send({
        ...apiError("NOT_FOUND", "Record not found"),
        meta: { requestId, timestamp: new Date().toISOString() },
      });
      return;
    }
  }

  // --- Rate limit errors (from @fastify/rate-limit) ---
  if ((err as FastifyError).statusCode === 429) {
    reply.status(429).send({
      ...apiError("RATE_LIMIT_EXCEEDED", "Too many requests. Please try again later."),
      meta: { requestId, timestamp: new Date().toISOString() },
    });
    return;
  }

  // --- Unknown / unhandled errors ---
  request.log.error({ err, requestId }, "Unhandled error");
  reply.status(500).send({
    ...apiError(
      "INTERNAL_ERROR",
      process.env.NODE_ENV === "production"
        ? "An unexpected error occurred"
        : err.message,
    ),
    meta: { requestId, timestamp: new Date().toISOString() },
  });
}
