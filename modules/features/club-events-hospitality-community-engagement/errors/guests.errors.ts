import { ceventError } from "./error-factory.ts";
import { CEVENT_ERROR_CODES } from "./error-codes.ts";

export function guestsNotFound(guestsId: string) {
  return ceventError({
    code: CEVENT_ERROR_CODES.GUESTS_NOT_FOUND,
    details: { guestsId },
  });
}

export function guestsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ceventError({
    code: CEVENT_ERROR_CODES.GUESTS_INVALID_TRANSITION,
    details,
  });
}
