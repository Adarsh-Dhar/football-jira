import { squadError } from "./error-factory.ts";
import { SQUAD_ERROR_CODES } from "./error-codes.ts";

export function playerNotFound(playerId: string) {
  return squadError({
    code: SQUAD_ERROR_CODES.PLAYER_NOT_FOUND,
    details: { playerId },
  });
}

export function playerInvalidStatus(
  details?: Record<string, unknown>,
) {
  return squadError({
    code: SQUAD_ERROR_CODES.PLAYER_INVALID_STATUS,
    details,
  });
}

export function playerSquadNumberConflict(
  squadNumber: number,
  details?: Record<string, unknown>,
) {
  return squadError({
    code: SQUAD_ERROR_CODES.PLAYER_SQUAD_NUMBER_CONFLICT,
    message: `Squad number ${squadNumber} is already assigned`,
    details: { squadNumber, ...details },
  });
}
