import { fixtureError } from "./error-factory.ts";
import { FIXTURE_ERROR_CODES } from "./error-codes.ts";

export function competitionNotFound(competitionId: string) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.COMPETITION_NOT_FOUND,
    details: { competitionId },
  });
}

export function competitionInvalidStatus(
  details?: Record<string, unknown>,
) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.COMPETITION_INVALID_STATUS,
    details,
  });
}
