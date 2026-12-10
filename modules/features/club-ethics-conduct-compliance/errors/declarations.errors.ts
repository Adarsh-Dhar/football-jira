import { ethicsError } from "./error-factory.ts";
import { ETHICS_ERROR_CODES } from "./error-codes.ts";

export function declarationsNotFound(declarationsId: string) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.DECLARATIONS_NOT_FOUND,
    details: { declarationsId },
  });
}

export function declarationsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.DECLARATIONS_INVALID_TRANSITION,
    details,
  });
}
