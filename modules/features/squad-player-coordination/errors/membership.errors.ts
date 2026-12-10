import { squadError } from "./error-factory.ts";
import { SQUAD_ERROR_CODES } from "./error-codes.ts";

export function membershipNotFound(membershipId: string) {
  return squadError({
    code: SQUAD_ERROR_CODES.MEMBERSHIP_NOT_FOUND,
    details: { membershipId },
  });
}

export function membershipInvalidStatus(
  details?: Record<string, unknown>,
) {
  return squadError({
    code: SQUAD_ERROR_CODES.MEMBERSHIP_INVALID_STATUS,
    details,
  });
}

export function membershipAlreadyActive(
  details?: Record<string, unknown>,
) {
  return squadError({
    code: SQUAD_ERROR_CODES.MEMBERSHIP_ALREADY_ACTIVE,
    details,
  });
}

export function membershipSquadNotActive(
  details?: Record<string, unknown>,
) {
  return squadError({
    code: SQUAD_ERROR_CODES.MEMBERSHIP_SQUAD_NOT_ACTIVE,
    details,
  });
}

export function membershipPlayerNotActive(
  details?: Record<string, unknown>,
) {
  return squadError({
    code: SQUAD_ERROR_CODES.MEMBERSHIP_PLAYER_NOT_ACTIVE,
    details,
  });
}
