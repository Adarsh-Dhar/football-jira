import { squadError } from "./error-factory.ts";
import { SQUAD_ERROR_CODES } from "./error-codes.ts";

export function availabilityNotFound(availabilityId: string) {
  return squadError({
    code: SQUAD_ERROR_CODES.AVAILABILITY_NOT_FOUND,
    details: { availabilityId },
  });
}

export function availabilityInvalidStatus(
  details?: Record<string, unknown>,
) {
  return squadError({
    code: SQUAD_ERROR_CODES.AVAILABILITY_INVALID_STATUS,
    details,
  });
}

export function availabilitySuperseded(
  details?: Record<string, unknown>,
) {
  return squadError({
    code: SQUAD_ERROR_CODES.AVAILABILITY_SUPERSEDED,
    details,
  });
}

export function availabilityPlayerNotFound(playerId: string) {
  return squadError({
    code: SQUAD_ERROR_CODES.AVAILABILITY_PLAYER_NOT_FOUND,
    details: { playerId },
  });
}
