import { aiopsError } from "./error-factory.ts";
import { AIOPS_ERROR_CODES } from "./error-codes.ts";

export function queriesNotFound(queriesId: string) {
  return aiopsError({
    code: AIOPS_ERROR_CODES.QUERIES_NOT_FOUND,
    details: { queriesId },
  });
}

export function queriesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return aiopsError({
    code: AIOPS_ERROR_CODES.QUERIES_INVALID_TRANSITION,
    details,
  });
}
