import { ethicsError } from "./error-factory.ts";
import { ETHICS_ERROR_CODES } from "./error-codes.ts";

export function giftsHospitalityNotFound(gifts_hospitalityId: string) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.GIFTS_HOSPITALITY_NOT_FOUND,
    details: { gifts_hospitalityId },
  });
}

export function giftsHospitalityInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.GIFTS_HOSPITALITY_INVALID_TRANSITION,
    details,
  });
}
