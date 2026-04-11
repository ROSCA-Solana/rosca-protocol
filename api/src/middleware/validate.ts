/**
 * Request validation middleware using Zod schemas.
 */
import { FastifyRequest, FastifyReply } from "fastify";
import { ZodSchema, ZodError } from "zod";
import { ValidationError } from "../errors";

interface ValidationTarget {
  body?: ZodSchema;
  params?: ZodSchema;
  query?: ZodSchema;
}

/**
 * Create a preHandler that validates request body, params, and/or query against Zod schemas.
 *
 * Usage:
 *   { preHandler: [validate({ body: createPodSchema })] }
 *   { preHandler: [validate({ body: createPodSchema, params: podParamsSchema })] }
 */
export function validate(schemas: ValidationTarget) {
  return async function validateHandler(
    request: FastifyRequest,
    _reply: FastifyReply,
  ): Promise<void> {
    const errors: Record<string, any> = {};

    if (schemas.body) {
      const result = schemas.body.safeParse(request.body);
      if (!result.success) {
        errors.body = formatZodError(result.error);
      } else {
        (request as any).validatedBody = result.data;
      }
    }

    if (schemas.params) {
      const result = schemas.params.safeParse(request.params);
      if (!result.success) {
        errors.params = formatZodError(result.error);
      } else {
        (request as any).validatedParams = result.data;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(request.query);
      if (!result.success) {
        errors.query = formatZodError(result.error);
      } else {
        (request as any).validatedQuery = result.data;
      }
    }

    if (Object.keys(errors).length > 0) {
      throw new ValidationError("Request validation failed", errors);
    }
  };
}

/**
 * Format a ZodError into a clean, human-readable structure.
 */
function formatZodError(error: ZodError): Array<{ field: string; message: string }> {
  return error.issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));
}
