import { squadError } from "./error-factory.ts";
import { SQUAD_ERROR_CODES } from "./error-codes.ts";

export function emergencyContactNotFound(contactId: string) {
  return squadError({
    code: SQUAD_ERROR_CODES.EMERGENCY_CONTACT_NOT_FOUND,
    details: { contactId },
  });
}

export function emergencyContactPlayerNotFound(playerId: string) {
  return squadError({
    code: SQUAD_ERROR_CODES.EMERGENCY_CONTACT_PLAYER_NOT_FOUND,
    details: { playerId },
  });
}
