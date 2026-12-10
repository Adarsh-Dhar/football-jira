import { logiError } from "./error-factory.ts";
import { LOGI_ERROR_CODES } from "./error-codes.ts";

export function travellerManifestNotFound(traveller_manifestId: string) {
  return logiError({
    code: LOGI_ERROR_CODES.TRAVELLER_MANIFEST_NOT_FOUND,
    details: { traveller_manifestId },
  });
}

export function travellerManifestInvalidTransition(
  details?: Record<string, unknown>,
) {
  return logiError({
    code: LOGI_ERROR_CODES.TRAVELLER_MANIFEST_INVALID_TRANSITION,
    details,
  });
}
