import { eligError } from "./error-factory.ts";
import { ELIG_ERROR_CODES } from "./error-codes.ts";

export function squadAlertNotFound(alertId: string) {
  return eligError({
    code: ELIG_ERROR_CODES.SQUAD_ALERT_NOT_FOUND,
    details: { alertId },
  });
}

export function squadAlertInvalidTransition(
  details?: Record<string, unknown>,
) {
  return eligError({
    code: ELIG_ERROR_CODES.SQUAD_ALERT_INVALID_TRANSITION,
    details,
  });
}

export function squadAlertDuplicate(
  details?: Record<string, unknown>,
) {
  return eligError({
    code: ELIG_ERROR_CODES.SQUAD_ALERT_DUPLICATE,
    details,
  });
}
