import { fixtureError } from "./error-factory.ts";
import { FIXTURE_ERROR_CODES } from "./error-codes.ts";

export function matchweekNotFound(matchweekId: string) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.MATCHWEEK_NOT_FOUND,
    details: { matchweekId },
  });
}

export function matchweekInvalidTransition(
  details?: Record<string, unknown>,
) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.MATCHWEEK_INVALID_TRANSITION,
    details,
  });
}

export function matchweekInvalidDates(
  details?: Record<string, unknown>,
) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.MATCHWEEK_INVALID_DATES,
    details,
  });
}
