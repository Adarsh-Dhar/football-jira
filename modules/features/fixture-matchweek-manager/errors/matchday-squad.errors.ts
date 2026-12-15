import { fixtureError } from "./error-factory.ts";
import { FIXTURE_ERROR_CODES } from "./error-codes.ts";

export function matchdaySquadNotFound(selectionId: string) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_NOT_FOUND,
    details: { selectionId },
  });
}

export function matchdaySquadInvalidTransition(
  details?: Record<string, unknown>,
) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_INVALID_TRANSITION,
    details,
  });
}

export function matchdaySquadFixtureNotSelectable(
  details?: Record<string, unknown>,
) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_FIXTURE_NOT_SELECTABLE,
    details,
  });
}

export function matchdaySquadPlayerIneligible(
  details?: Record<string, unknown>,
) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_PLAYER_INELIGIBLE,
    details,
  });
}
