import { facError } from "./error-factory.ts";
import { FAC_ERROR_CODES } from "./error-codes.ts";

export function incidentsNotFound(incidentsId: string) {
  return facError({
    code: FAC_ERROR_CODES.INCIDENTS_NOT_FOUND,
    details: { incidentsId },
  });
}

export function incidentsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return facError({
    code: FAC_ERROR_CODES.INCIDENTS_INVALID_TRANSITION,
    details,
  });
}
