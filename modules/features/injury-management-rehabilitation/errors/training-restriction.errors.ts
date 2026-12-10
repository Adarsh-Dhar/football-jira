import { injuryError } from "./error-factory.ts";
import { INJURY_ERROR_CODES } from "./error-codes.ts";

export function trainingRestrictionNotFound(restrictionId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.TRAINING_RESTRICTION_NOT_FOUND,
    details: { restrictionId },
  });
}

export function trainingRestrictionInvalidTransition(
  details?: Record<string, unknown>,
) {
  return injuryError({
    code: INJURY_ERROR_CODES.TRAINING_RESTRICTION_INVALID_TRANSITION,
    details,
  });
}
