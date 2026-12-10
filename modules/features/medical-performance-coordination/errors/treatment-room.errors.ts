import { medpError } from "./error-factory.ts";
import { MEDP_ERROR_CODES } from "./error-codes.ts";

export function treatmentRoomNotFound(bookingId: string) {
  return medpError({
    code: MEDP_ERROR_CODES.TREATMENT_ROOM_NOT_FOUND,
    details: { bookingId },
  });
}

export function treatmentRoomInvalidTransition(
  details?: Record<string, unknown>,
) {
  return medpError({
    code: MEDP_ERROR_CODES.TREATMENT_ROOM_INVALID_TRANSITION,
    details,
  });
}

export function treatmentRoomInvalidWindow(
  details?: Record<string, unknown>,
) {
  return medpError({
    code: MEDP_ERROR_CODES.TREATMENT_ROOM_INVALID_WINDOW,
    details,
  });
}

export function treatmentRoomOverlap(
  details?: Record<string, unknown>,
) {
  return medpError({
    code: MEDP_ERROR_CODES.TREATMENT_ROOM_OVERLAP,
    details,
  });
}
