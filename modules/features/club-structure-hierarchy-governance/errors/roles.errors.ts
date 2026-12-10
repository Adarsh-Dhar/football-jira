import { govError } from "./error-factory.ts";
import { GOV_ERROR_CODES } from "./error-codes.ts";

export function rolesNotFound(rolesId: string) {
  return govError({
    code: GOV_ERROR_CODES.ROLES_NOT_FOUND,
    details: { rolesId },
  });
}

export function rolesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return govError({
    code: GOV_ERROR_CODES.ROLES_INVALID_TRANSITION,
    details,
  });
}
