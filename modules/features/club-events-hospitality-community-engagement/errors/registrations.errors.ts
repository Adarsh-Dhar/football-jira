import { ceventError } from "./error-factory.ts";
import { CEVENT_ERROR_CODES } from "./error-codes.ts";

export function registrationsNotFound(registrationsId: string) {
  return ceventError({
    code: CEVENT_ERROR_CODES.REGISTRATIONS_NOT_FOUND,
    details: { registrationsId },
  });
}

export function registrationsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ceventError({
    code: CEVENT_ERROR_CODES.REGISTRATIONS_INVALID_TRANSITION,
    details,
  });
}
