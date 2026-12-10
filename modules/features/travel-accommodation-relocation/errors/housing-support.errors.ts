import { accomError } from "./error-factory.ts";
import { ACCOM_ERROR_CODES } from "./error-codes.ts";

export function housingSupportNotFound(housing_supportId: string) {
  return accomError({
    code: ACCOM_ERROR_CODES.HOUSING_SUPPORT_NOT_FOUND,
    details: { housing_supportId },
  });
}

export function housingSupportInvalidTransition(
  details?: Record<string, unknown>,
) {
  return accomError({
    code: ACCOM_ERROR_CODES.HOUSING_SUPPORT_INVALID_TRANSITION,
    details,
  });
}
