import { pprError } from "./error-factory.ts";
import { PPR_ERROR_CODES } from "./error-codes.ts";

export function mediaAppearancesNotFound(media_appearancesId: string) {
  return pprError({
    code: PPR_ERROR_CODES.MEDIA_APPEARANCES_NOT_FOUND,
    details: { media_appearancesId },
  });
}

export function mediaAppearancesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return pprError({
    code: PPR_ERROR_CODES.MEDIA_APPEARANCES_INVALID_TRANSITION,
    details,
  });
}
