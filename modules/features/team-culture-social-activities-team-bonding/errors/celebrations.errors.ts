import { cultureError } from "./error-factory.ts";
import { CULTURE_ERROR_CODES } from "./error-codes.ts";

export function celebrationsNotFound(celebrationsId: string) {
  return cultureError({
    code: CULTURE_ERROR_CODES.CELEBRATIONS_NOT_FOUND,
    details: { celebrationsId },
  });
}

export function celebrationsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return cultureError({
    code: CULTURE_ERROR_CODES.CELEBRATIONS_INVALID_TRANSITION,
    details,
  });
}
