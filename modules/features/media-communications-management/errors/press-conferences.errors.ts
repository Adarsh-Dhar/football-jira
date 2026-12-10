import { mediaError } from "./error-factory.ts";
import { MEDIA_ERROR_CODES } from "./error-codes.ts";

export function pressConferencesNotFound(press_conferencesId: string) {
  return mediaError({
    code: MEDIA_ERROR_CODES.PRESS_CONFERENCES_NOT_FOUND,
    details: { press_conferencesId },
  });
}

export function pressConferencesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return mediaError({
    code: MEDIA_ERROR_CODES.PRESS_CONFERENCES_INVALID_TRANSITION,
    details,
  });
}
