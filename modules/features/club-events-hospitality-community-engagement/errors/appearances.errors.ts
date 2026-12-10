import { ceventError } from "./error-factory.ts";
import { CEVENT_ERROR_CODES } from "./error-codes.ts";

export function appearancesNotFound(appearancesId: string) {
  return ceventError({
    code: CEVENT_ERROR_CODES.APPEARANCES_NOT_FOUND,
    details: { appearancesId },
  });
}

export function appearancesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ceventError({
    code: CEVENT_ERROR_CODES.APPEARANCES_INVALID_TRANSITION,
    details,
  });
}
