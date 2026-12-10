import { coachError } from "./error-factory.ts";
import { COACH_ERROR_CODES } from "./error-codes.ts";

export function developmentObjectiveNotFound(objectiveId: string) {
  return coachError({
    code: COACH_ERROR_CODES.DEVELOPMENT_OBJECTIVE_NOT_FOUND,
    details: { objectiveId },
  });
}

export function developmentObjectiveInvalidStatus(
  details?: Record<string, unknown>,
) {
  return coachError({
    code: COACH_ERROR_CODES.DEVELOPMENT_OBJECTIVE_INVALID_STATUS,
    details,
  });
}

export function developmentObjectiveInvalidDate(
  details?: Record<string, unknown>,
) {
  return coachError({
    code: COACH_ERROR_CODES.DEVELOPMENT_OBJECTIVE_INVALID_DATE,
    details,
  });
}
