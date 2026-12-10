import { injuryError } from "./error-factory.ts";
import { INJURY_ERROR_CODES } from "./error-codes.ts";

export function clearanceNotFound(clearanceId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.CLEARANCE_NOT_FOUND,
    details: { clearanceId },
  });
}

export function clearanceInvalidTransition(
  details?: Record<string, unknown>,
) {
  return injuryError({
    code: INJURY_ERROR_CODES.CLEARANCE_INVALID_TRANSITION,
    details,
  });
}

export function clearanceInjuryNotFound(injuryId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.CLEARANCE_INJURY_NOT_FOUND,
    details: { injuryId },
  });
}

export function clearanceApprovalRequired() {
  return injuryError({
    code: INJURY_ERROR_CODES.CLEARANCE_APPROVAL_REQUIRED,
  });
}

export function clearanceDuplicate(
  details?: Record<string, unknown>,
) {
  return injuryError({
    code: INJURY_ERROR_CODES.CLEARANCE_DUPLICATE,
    details,
  });
}
