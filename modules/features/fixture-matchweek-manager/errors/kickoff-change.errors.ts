import { fixtureError } from "./error-factory.ts";
import { FIXTURE_ERROR_CODES } from "./error-codes.ts";

export function kickoffChangeNotFound(changeId: string) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.KICKOFF_CHANGE_NOT_FOUND,
    details: { changeId },
  });
}

export function kickoffChangeInvalidTransition(
  details?: Record<string, unknown>,
) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.KICKOFF_CHANGE_INVALID_TRANSITION,
    details,
  });
}

export function kickoffChangeFixtureNotEditable(
  details?: Record<string, unknown>,
) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.KICKOFF_CHANGE_FIXTURE_NOT_EDITABLE,
    details,
  });
}
