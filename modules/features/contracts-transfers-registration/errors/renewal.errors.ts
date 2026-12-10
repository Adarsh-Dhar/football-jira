import { ctrError } from "./error-factory.ts";
import { CTR_ERROR_CODES } from "./error-codes.ts";

export function renewalNotFound(renewalId: string) {
  return ctrError({
    code: CTR_ERROR_CODES.RENEWAL_NOT_FOUND,
    details: { renewalId },
  });
}

export function renewalInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ctrError({
    code: CTR_ERROR_CODES.RENEWAL_INVALID_TRANSITION,
    details,
  });
}
