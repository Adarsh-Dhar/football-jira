import { medpError } from "./error-factory.ts";
import { MEDP_ERROR_CODES } from "./error-codes.ts";

export function clearanceRequestNotFound(requestId: string) {
  return medpError({
    code: MEDP_ERROR_CODES.CLEARANCE_REQUEST_NOT_FOUND,
    details: { requestId },
  });
}

export function clearanceRequestInvalidTransition(
  details?: Record<string, unknown>,
) {
  return medpError({
    code: MEDP_ERROR_CODES.CLEARANCE_REQUEST_INVALID_TRANSITION,
    details,
  });
}
