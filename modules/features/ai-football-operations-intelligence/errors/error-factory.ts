import { HttpError } from "./app-error.ts";
import { ERROR_CATALOGUE } from "./error-catalogue.ts";
import type { AiopsErrorCode } from "./error-codes.ts";

export interface AiopsErrorOptions {
  code: AiopsErrorCode;
  message?: string;
  details?: unknown;
  cause?: unknown;
}

/**
 * Build an HttpError from a stable aiops-module error code,
 * applying the catalogue's default status and message.
 */
export function aiopsError(
  options: AiopsErrorOptions,
): HttpError {
  const entry = ERROR_CATALOGUE[options.code];

  return new HttpError(entry.status, options.message ?? entry.message, {
    code: options.code,
    details: options.details,
    cause: options.cause,
  });
}
