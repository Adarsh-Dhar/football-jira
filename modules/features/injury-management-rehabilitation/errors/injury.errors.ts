import { injuryError } from "./error-factory.ts";
import { INJURY_ERROR_CODES } from "./error-codes.ts";

export function injuryNotFound(injuryId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.INJURY_NOT_FOUND,
    details: { injuryId },
  });
}

export function injuryInvalidTransition(
  details?: Record<string, unknown>,
) {
  return injuryError({
    code: INJURY_ERROR_CODES.INJURY_INVALID_TRANSITION,
    details,
  });
}
