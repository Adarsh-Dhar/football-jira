import { secError } from "./error-factory.ts";
import { SEC_ERROR_CODES } from "./error-codes.ts";

export function incidentsNotFound(incidentsId: string) {
  return secError({
    code: SEC_ERROR_CODES.INCIDENTS_NOT_FOUND,
    details: { incidentsId },
  });
}

export function incidentsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return secError({
    code: SEC_ERROR_CODES.INCIDENTS_INVALID_TRANSITION,
    details,
  });
}
