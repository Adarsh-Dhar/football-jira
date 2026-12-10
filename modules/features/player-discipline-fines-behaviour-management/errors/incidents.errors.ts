import { discError } from "./error-factory.ts";
import { DISC_ERROR_CODES } from "./error-codes.ts";

export function incidentsNotFound(incidentsId: string) {
  return discError({
    code: DISC_ERROR_CODES.INCIDENTS_NOT_FOUND,
    details: { incidentsId },
  });
}

export function incidentsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return discError({
    code: DISC_ERROR_CODES.INCIDENTS_INVALID_TRANSITION,
    details,
  });
}
