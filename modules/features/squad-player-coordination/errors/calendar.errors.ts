import { squadError } from "./error-factory.ts";
import { SQUAD_ERROR_CODES } from "./error-codes.ts";

export function calendarNotFound(entryId: string) {
  return squadError({
    code: SQUAD_ERROR_CODES.CALENDAR_NOT_FOUND,
    details: { entryId },
  });
}

export function calendarInvalidRange(
  details?: Record<string, unknown>,
) {
  return squadError({
    code: SQUAD_ERROR_CODES.CALENDAR_INVALID_RANGE,
    details,
  });
}

export function calendarPlayerNotFound(playerId: string) {
  return squadError({
    code: SQUAD_ERROR_CODES.CALENDAR_PLAYER_NOT_FOUND,
    details: { playerId },
  });
}
