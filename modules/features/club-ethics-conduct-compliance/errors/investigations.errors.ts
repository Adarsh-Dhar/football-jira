import { ethicsError } from "./error-factory.ts";
import { ETHICS_ERROR_CODES } from "./error-codes.ts";

export function investigationsNotFound(investigationsId: string) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.INVESTIGATIONS_NOT_FOUND,
    details: { investigationsId },
  });
}

export function investigationsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.INVESTIGATIONS_INVALID_TRANSITION,
    details,
  });
}
