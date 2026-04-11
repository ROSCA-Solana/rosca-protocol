/**
 * Request ID middleware — attaches unique ID to every request for tracing.
 */
import { FastifyRequest, FastifyReply } from "fastify";
import { randomUUID } from "crypto";

/**
 * Generates a unique request ID and attaches it to the request and response headers.
 * If the client sends X-Request-Id, it is preserved.
 */
export async function requestId(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const id =
    (request.headers["x-request-id"] as string) || randomUUID();
  (request as any).requestId = id;
  reply.header("X-Request-Id", id);
}
