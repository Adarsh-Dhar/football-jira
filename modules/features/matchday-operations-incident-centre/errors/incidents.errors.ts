import { mdayError } from "./error-factory.ts";
import { MDAY_ERROR_CODES } from "./error-codes.ts";

export function incidentsNotFound(incidentsId: string) {
  return mdayError({
    code: MDAY_ERROR_CODES.INCIDENTS_NOT_FOUND,
    details: { incidentsId },
  });
}

export function incidentsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return mdayError({
    code: MDAY_ERROR_CODES.INCIDENTS_INVALID_TRANSITION,
    details,
  });
}
