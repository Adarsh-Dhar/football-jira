import { mediaError } from "./error-factory.ts";
import { MEDIA_ERROR_CODES } from "./error-codes.ts";

export function accreditationsNotFound(accreditationsId: string) {
  return mediaError({
    code: MEDIA_ERROR_CODES.ACCREDITATIONS_NOT_FOUND,
    details: { accreditationsId },
  });
}

export function accreditationsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return mediaError({
    code: MEDIA_ERROR_CODES.ACCREDITATIONS_INVALID_TRANSITION,
    details,
  });
}
