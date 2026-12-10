import { squadError } from "./error-factory.ts";
import { SQUAD_ERROR_CODES } from "./error-codes.ts";

export function squadNotFound(squadId: string) {
  return squadError({
    code: SQUAD_ERROR_CODES.SQUAD_NOT_FOUND,
    details: { squadId },
  });
}

export function squadInvalidStatus(
  details?: Record<string, unknown>,
) {
  return squadError({
    code: SQUAD_ERROR_CODES.SQUAD_INVALID_STATUS,
    details,
  });
}

export function squadDuplicate(
  details?: Record<string, unknown>,
) {
  return squadError({
    code: SQUAD_ERROR_CODES.SQUAD_DUPLICATE,
    details,
  });
}
