import { logiError } from "./error-factory.ts";
import { LOGI_ERROR_CODES } from "./error-codes.ts";

export function disruptionsNotFound(disruptionsId: string) {
  return logiError({
    code: LOGI_ERROR_CODES.DISRUPTIONS_NOT_FOUND,
    details: { disruptionsId },
  });
}

export function disruptionsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return logiError({
    code: LOGI_ERROR_CODES.DISRUPTIONS_INVALID_TRANSITION,
    details,
  });
}
