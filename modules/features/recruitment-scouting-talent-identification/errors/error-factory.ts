import { HttpError } from "./app-error.ts";
import { ERROR_CATALOGUE } from "./error-catalogue.ts";
import type { RecruitErrorCode } from "./error-codes.ts";

export interface RecruitErrorOptions {
  code: RecruitErrorCode;
  message?: string;
  details?: unknown;
  cause?: unknown;
}

/**
 * Build an HttpError from a stable recruit-module error code,
 * applying the catalogue's default status and message.
 */
export function recruitError(
  options: RecruitErrorOptions,
): HttpError {
  const entry = ERROR_CATALOGUE[options.code];

  return new HttpError(entry.status, options.message ?? entry.message, {
    code: options.code,
    details: options.details,
    cause: options.cause,
  });
}
