import { injuryError } from "./error-factory.ts";
import { INJURY_ERROR_CODES } from "./error-codes.ts";

export function returnToTrainingNotFound(stageId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.RETURN_TO_TRAINING_NOT_FOUND,
    details: { stageId },
  });
}

export function returnToTrainingInvalidTransition(
  details?: Record<string, unknown>,
) {
  return injuryError({
    code: INJURY_ERROR_CODES.RETURN_TO_TRAINING_INVALID_TRANSITION,
    details,
  });
}

export function returnToTrainingInjuryNotFound(injuryId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.RETURN_TO_TRAINING_INJURY_NOT_FOUND,
    details: { injuryId },
  });
}
