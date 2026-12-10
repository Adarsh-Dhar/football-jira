import { pprError } from "./error-factory.ts";
import { PPR_ERROR_CODES } from "./error-codes.ts";

export function mediaRequestsNotFound(media_requestsId: string) {
  return pprError({
    code: PPR_ERROR_CODES.MEDIA_REQUESTS_NOT_FOUND,
    details: { media_requestsId },
  });
}

export function mediaRequestsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return pprError({
    code: PPR_ERROR_CODES.MEDIA_REQUESTS_INVALID_TRANSITION,
    details,
  });
}
