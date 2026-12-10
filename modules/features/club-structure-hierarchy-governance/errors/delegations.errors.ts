import { govError } from "./error-factory.ts";
import { GOV_ERROR_CODES } from "./error-codes.ts";

export function delegationsNotFound(delegationsId: string) {
  return govError({
    code: GOV_ERROR_CODES.DELEGATIONS_NOT_FOUND,
    details: { delegationsId },
  });
}

export function delegationsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return govError({
    code: GOV_ERROR_CODES.DELEGATIONS_INVALID_TRANSITION,
    details,
  });
}
