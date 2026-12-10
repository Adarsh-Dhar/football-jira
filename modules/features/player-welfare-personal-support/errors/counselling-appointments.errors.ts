import { welfError } from "./error-factory.ts";
import { WELF_ERROR_CODES } from "./error-codes.ts";

export function counsellingAppointmentsNotFound(counselling_appointmentsId: string) {
  return welfError({
    code: WELF_ERROR_CODES.COUNSELLING_APPOINTMENTS_NOT_FOUND,
    details: { counselling_appointmentsId },
  });
}

export function counsellingAppointmentsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return welfError({
    code: WELF_ERROR_CODES.COUNSELLING_APPOINTMENTS_INVALID_TRANSITION,
    details,
  });
}
