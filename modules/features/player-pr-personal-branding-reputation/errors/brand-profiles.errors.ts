import { pprError } from "./error-factory.ts";
import { PPR_ERROR_CODES } from "./error-codes.ts";

export function brandProfilesNotFound(brand_profilesId: string) {
  return pprError({
    code: PPR_ERROR_CODES.BRAND_PROFILES_NOT_FOUND,
    details: { brand_profilesId },
  });
}

export function brandProfilesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return pprError({
    code: PPR_ERROR_CODES.BRAND_PROFILES_INVALID_TRANSITION,
    details,
  });
}
