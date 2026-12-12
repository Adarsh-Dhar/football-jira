import type {
  NextFunction,
  Request,
  Response,
} from "express";

import { ZodError } from "zod";

import { HttpError } from "../errors/app-error.ts";
import { IntegrationError } from "../integrations/common/errors.ts";

/**
 * Terminal error handler. Maps known error types to HTTP
 * responses with a consistent shape and hides internals.
 * Must be registered after all routes.
 */
export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const requestId =
    req.requestId ??
    (req.headers["x-request-id"] as string | undefined);

  if (error instanceof HttpError) {
    // A wrapped Postgres error usually means the request data was
    // invalid (bad uuid, missing FK, check violation) - surface it
    // as a client error instead of a 500.
    const pgCode =
      error.cause !== null && typeof error.cause === "object"
        ? (error.cause as { code?: unknown }).code
        : undefined;
    const status =
      error.status === 500 && pgCode === "22P02"
        ? 400
        : error.status === 500 &&
            (pgCode === "23502" ||
              pgCode === "23503" ||
              pgCode === "23505" ||
              pgCode === "23514")
          ? 409
          : error.status;
    res.status(status).json({
      error: error.message,
      code: error.code,
      ...(error.details !== undefined
        ? { details: error.details }
        : {}),
      ...(requestId ? { requestId } : {}),
    });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      error: "Request validation failed",
      code: "validation_error",
      details: error.issues,
      ...(requestId ? { requestId } : {}),
    });
    return;
  }

  if (error instanceof IntegrationError) {
    const status =
      error.status && error.status >= 400 && error.status < 600
        ? error.status
        : error.retryable
          ? 503
          : 502;

    res.status(status).json({
      error: "An upstream integration failed",
      code: "integration_error",
      provider: error.provider,
      ...(requestId ? { requestId } : {}),
    });
    return;
  }

  if (
    error instanceof Error &&
    "type" in error &&
    (error as { type?: string }).type === "entity.parse.failed"
  ) {
    res.status(400).json({
      error: "Malformed request body",
      code: "bad_request",
      ...(requestId ? { requestId } : {}),
    });
    return;
  }

  console.error("Unhandled error", {
    requestId,
    path: req.originalUrl,
    error,
  });

  res.status(500).json({
    error: "Internal server error",
    code: "internal_error",
    ...(requestId ? { requestId } : {}),
  });
}
