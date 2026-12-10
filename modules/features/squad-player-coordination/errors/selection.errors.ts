import { squadError } from "./error-factory.ts";
import { SQUAD_ERROR_CODES } from "./error-codes.ts";

export function selectionNotFound(selectionId: string) {
  return squadError({
    code: SQUAD_ERROR_CODES.SELECTION_NOT_FOUND,
    details: { selectionId },
  });
}

export function selectionInvalidStatus(
  details?: Record<string, unknown>,
) {
  return squadError({
    code: SQUAD_ERROR_CODES.SELECTION_INVALID_STATUS,
    details,
  });
}

export function selectionDuplicate(
  details?: Record<string, unknown>,
) {
  return squadError({
    code: SQUAD_ERROR_CODES.SELECTION_DUPLICATE,
    details,
  });
}

export function selectionPlayerUnavailable(
  details?: Record<string, unknown>,
) {
  return squadError({
    code: SQUAD_ERROR_CODES.SELECTION_PLAYER_UNAVAILABLE,
    details,
  });
}

export function selectionPlayerNotFound(playerId: string) {
  return squadError({
    code: SQUAD_ERROR_CODES.SELECTION_PLAYER_NOT_FOUND,
    details: { playerId },
  });
}
