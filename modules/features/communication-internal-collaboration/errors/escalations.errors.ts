import { commsError } from "./error-factory.ts";
import { COMMS_ERROR_CODES } from "./error-codes.ts";

export function escalationsNotFound(escalationsId: string) {
  return commsError({
    code: COMMS_ERROR_CODES.ESCALATIONS_NOT_FOUND,
    details: { escalationsId },
  });
}

export function escalationsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return commsError({
    code: COMMS_ERROR_CODES.ESCALATIONS_INVALID_TRANSITION,
    details,
  });
}
