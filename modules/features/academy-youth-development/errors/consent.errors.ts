import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function consentRequired(
  details?: Record<string, unknown>,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.CONSENT_REQUIRED,
    details,
  });
}

export function consentExpired(
  details?: Record<string, unknown>,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.CONSENT_EXPIRED,
    details,
  });
}

export function consentWithdrawn(
  details?: Record<string, unknown>,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.CONSENT_WITHDRAWN,
    details,
  });
}
