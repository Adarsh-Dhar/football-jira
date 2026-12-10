import { ctrError } from "./error-factory.ts";
import { CTR_ERROR_CODES } from "./error-codes.ts";

export function registrationNotFound(registrationId: string) {
  return ctrError({
    code: CTR_ERROR_CODES.REGISTRATION_NOT_FOUND,
    details: { registrationId },
  });
}

export function registrationInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ctrError({
    code: CTR_ERROR_CODES.REGISTRATION_INVALID_TRANSITION,
    details,
  });
}
