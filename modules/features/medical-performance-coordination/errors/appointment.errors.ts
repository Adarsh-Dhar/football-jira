import { medpError } from "./error-factory.ts";
import { MEDP_ERROR_CODES } from "./error-codes.ts";

export function appointmentNotFound(appointmentId: string) {
  return medpError({
    code: MEDP_ERROR_CODES.APPOINTMENT_NOT_FOUND,
    details: { appointmentId },
  });
}

export function appointmentInvalidTransition(
  details?: Record<string, unknown>,
) {
  return medpError({
    code: MEDP_ERROR_CODES.APPOINTMENT_INVALID_TRANSITION,
    details,
  });
}
