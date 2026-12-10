import { pprError } from "./error-factory.ts";
import { PPR_ERROR_CODES } from "./error-codes.ts";

export function reputationIncidentsNotFound(reputation_incidentsId: string) {
  return pprError({
    code: PPR_ERROR_CODES.REPUTATION_INCIDENTS_NOT_FOUND,
    details: { reputation_incidentsId },
  });
}

export function reputationIncidentsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return pprError({
    code: PPR_ERROR_CODES.REPUTATION_INCIDENTS_INVALID_TRANSITION,
    details,
  });
}
