import { ceventError } from "./error-factory.ts";
import { CEVENT_ERROR_CODES } from "./error-codes.ts";

export function partnersNotFound(partnersId: string) {
  return ceventError({
    code: CEVENT_ERROR_CODES.PARTNERS_NOT_FOUND,
    details: { partnersId },
  });
}

export function partnersInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ceventError({
    code: CEVENT_ERROR_CODES.PARTNERS_INVALID_TRANSITION,
    details,
  });
}
