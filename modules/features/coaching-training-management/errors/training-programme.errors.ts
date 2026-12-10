import { coachError } from "./error-factory.ts";
import { COACH_ERROR_CODES } from "./error-codes.ts";

export function trainingProgrammeNotFound(programmeId: string) {
  return coachError({
    code: COACH_ERROR_CODES.TRAINING_PROGRAMME_NOT_FOUND,
    details: { programmeId },
  });
}

export function trainingProgrammeInvalidStatus(
  details?: Record<string, unknown>,
) {
  return coachError({
    code: COACH_ERROR_CODES.TRAINING_PROGRAMME_INVALID_STATUS,
    details,
  });
}

export function trainingProgrammeInvalidDates(
  details?: Record<string, unknown>,
) {
  return coachError({
    code: COACH_ERROR_CODES.TRAINING_PROGRAMME_INVALID_DATES,
    details,
  });
}
