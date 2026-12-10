import { nutrError } from "./error-factory.ts";
import { NUTR_ERROR_CODES } from "./error-codes.ts";

export function matchdayCateringNotFound(matchday_cateringId: string) {
  return nutrError({
    code: NUTR_ERROR_CODES.MATCHDAY_CATERING_NOT_FOUND,
    details: { matchday_cateringId },
  });
}

export function matchdayCateringInvalidTransition(
  details?: Record<string, unknown>,
) {
  return nutrError({
    code: NUTR_ERROR_CODES.MATCHDAY_CATERING_INVALID_TRANSITION,
    details,
  });
}
