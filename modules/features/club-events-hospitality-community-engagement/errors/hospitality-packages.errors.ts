import { ceventError } from "./error-factory.ts";
import { CEVENT_ERROR_CODES } from "./error-codes.ts";

export function hospitalityPackagesNotFound(hospitality_packagesId: string) {
  return ceventError({
    code: CEVENT_ERROR_CODES.HOSPITALITY_PACKAGES_NOT_FOUND,
    details: { hospitality_packagesId },
  });
}

export function hospitalityPackagesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ceventError({
    code: CEVENT_ERROR_CODES.HOSPITALITY_PACKAGES_INVALID_TRANSITION,
    details,
  });
}
