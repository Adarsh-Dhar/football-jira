import { commsError } from "./error-factory.ts";
import { COMMS_ERROR_CODES } from "./error-codes.ts";

export function meetingsNotFound(meetingsId: string) {
  return commsError({
    code: COMMS_ERROR_CODES.MEETINGS_NOT_FOUND,
    details: { meetingsId },
  });
}

export function meetingsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return commsError({
    code: COMMS_ERROR_CODES.MEETINGS_INVALID_TRANSITION,
    details,
  });
}
