import { aiopsError } from "./error-factory.ts";
import { AIOPS_ERROR_CODES } from "./error-codes.ts";

export function briefingsNotFound(briefingsId: string) {
  return aiopsError({
    code: AIOPS_ERROR_CODES.BRIEFINGS_NOT_FOUND,
    details: { briefingsId },
  });
}

export function briefingsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return aiopsError({
    code: AIOPS_ERROR_CODES.BRIEFINGS_INVALID_TRANSITION,
    details,
  });
}
