import { commsError } from "./error-factory.ts";
import { COMMS_ERROR_CODES } from "./error-codes.ts";

export function acknowledgementsNotFound(acknowledgementsId: string) {
  return commsError({
    code: COMMS_ERROR_CODES.ACKNOWLEDGEMENTS_NOT_FOUND,
    details: { acknowledgementsId },
  });
}

export function acknowledgementsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return commsError({
    code: COMMS_ERROR_CODES.ACKNOWLEDGEMENTS_INVALID_TRANSITION,
    details,
  });
}
