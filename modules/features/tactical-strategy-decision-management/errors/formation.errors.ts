import { tactError } from "./error-factory.ts";
import { TACT_ERROR_CODES } from "./error-codes.ts";

export function formationNotFound(formationId: string) {
  return tactError({
    code: TACT_ERROR_CODES.FORMATION_NOT_FOUND,
    details: { formationId },
  });
}

export function formationInvalidStatus(
  details?: Record<string, unknown>,
) {
  return tactError({
    code: TACT_ERROR_CODES.FORMATION_INVALID_STATUS,
    details,
  });
}
