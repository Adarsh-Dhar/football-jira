import { injuryError } from "./error-factory.ts";
import { INJURY_ERROR_CODES } from "./error-codes.ts";

export function milestoneNotFound(milestoneId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.MILESTONE_NOT_FOUND,
    details: { milestoneId },
  });
}

export function milestoneInvalidTransition(
  details?: Record<string, unknown>,
) {
  return injuryError({
    code: INJURY_ERROR_CODES.MILESTONE_INVALID_TRANSITION,
    details,
  });
}

export function milestoneInjuryNotFound(injuryId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.MILESTONE_INJURY_NOT_FOUND,
    details: { injuryId },
  });
}
