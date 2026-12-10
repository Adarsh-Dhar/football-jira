import { secError } from "./error-factory.ts";
import { SEC_ERROR_CODES } from "./error-codes.ts";

export function accessPassesNotFound(access_passesId: string) {
  return secError({
    code: SEC_ERROR_CODES.ACCESS_PASSES_NOT_FOUND,
    details: { access_passesId },
  });
}

export function accessPassesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return secError({
    code: SEC_ERROR_CODES.ACCESS_PASSES_INVALID_TRANSITION,
    details,
  });
}
