import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function playerNotFound(playerId: string) {
  return academyError({
    code: ACADEMY_ERROR_CODES.PLAYER_NOT_FOUND,
    details: { playerId },
  });
}

export function playerAlreadyExists(
  details?: Record<string, unknown>,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.PLAYER_ALREADY_EXISTS,
    details,
  });
}

export function playerInvalidStatus(
  from: string,
  to: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.PLAYER_INVALID_STATUS,
    message: `Cannot transition player from ${from} to ${to}`,
    details: { from, to },
  });
}
