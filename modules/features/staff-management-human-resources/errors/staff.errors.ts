import { hrError } from "./error-factory.ts";
import { HR_ERROR_CODES } from "./error-codes.ts";

export function staffNotFound(staffId: string) {
  return hrError({
    code: HR_ERROR_CODES.STAFF_NOT_FOUND,
    details: { staffId },
  });
}

export function staffInvalidTransition(
  details?: Record<string, unknown>,
) {
  return hrError({
    code: HR_ERROR_CODES.STAFF_INVALID_TRANSITION,
    details,
  });
}
