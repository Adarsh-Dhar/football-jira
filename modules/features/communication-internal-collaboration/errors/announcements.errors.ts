import { commsError } from "./error-factory.ts";
import { COMMS_ERROR_CODES } from "./error-codes.ts";

export function announcementsNotFound(announcementsId: string) {
  return commsError({
    code: COMMS_ERROR_CODES.ANNOUNCEMENTS_NOT_FOUND,
    details: { announcementsId },
  });
}

export function announcementsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return commsError({
    code: COMMS_ERROR_CODES.ANNOUNCEMENTS_INVALID_TRANSITION,
    details,
  });
}
