import { ethicsError } from "./error-factory.ts";
import { ETHICS_ERROR_CODES } from "./error-codes.ts";

export function auditsNotFound(auditsId: string) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.AUDITS_NOT_FOUND,
    details: { auditsId },
  });
}

export function auditsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.AUDITS_INVALID_TRANSITION,
    details,
  });
}
