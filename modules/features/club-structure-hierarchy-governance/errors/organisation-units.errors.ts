import { govError } from "./error-factory.ts";
import { GOV_ERROR_CODES } from "./error-codes.ts";

export function organisationUnitsNotFound(organisation_unitsId: string) {
  return govError({
    code: GOV_ERROR_CODES.ORGANISATION_UNITS_NOT_FOUND,
    details: { organisation_unitsId },
  });
}

export function organisationUnitsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return govError({
    code: GOV_ERROR_CODES.ORGANISATION_UNITS_INVALID_TRANSITION,
    details,
  });
}
