import { HttpError } from "./app-error.ts";
import { ERROR_CATALOGUE } from "./error-catalogue.ts";
import type { InjuryErrorCode } from "./error-codes.ts";

export interface InjuryErrorOptions {
  code: InjuryErrorCode;
  message?: string;
  details?: unknown;
  cause?: unknown;
}

/**
 * Build an HttpError from a stable injury-module error code,
 * applying the catalogue's default status and message.
 */
export function injuryError(
  options: InjuryErrorOptions,
): HttpError {
  const entry = ERROR_CATALOGUE[options.code];

  return new HttpError(entry.status, options.message ?? entry.message, {
    code: options.code,
    details: options.details,
    cause: options.cause,
  });
}
