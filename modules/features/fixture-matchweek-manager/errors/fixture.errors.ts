import { fixtureError } from "./error-factory.ts";
import { FIXTURE_ERROR_CODES } from "./error-codes.ts";

export function fixtureNotFound(fixtureId: string) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.FIXTURE_NOT_FOUND,
    details: { fixtureId },
  });
}

export function fixtureInvalidStatus(
  details?: Record<string, unknown>,
) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.FIXTURE_INVALID_STATUS,
    details,
  });
}

export function fixtureScheduleConflict(
  details?: Record<string, unknown>,
) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.FIXTURE_SCHEDULE_CONFLICT,
    details,
  });
}
