import { pprError } from "./error-factory.ts";
import { PPR_ERROR_CODES } from "./error-codes.ts";

export function brandPartnershipsNotFound(brand_partnershipsId: string) {
  return pprError({
    code: PPR_ERROR_CODES.BRAND_PARTNERSHIPS_NOT_FOUND,
    details: { brand_partnershipsId },
  });
}

export function brandPartnershipsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return pprError({
    code: PPR_ERROR_CODES.BRAND_PARTNERSHIPS_INVALID_TRANSITION,
    details,
  });
}
