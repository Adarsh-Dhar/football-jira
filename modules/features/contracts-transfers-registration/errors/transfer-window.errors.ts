import { ctrError } from "./error-factory.ts";
import { CTR_ERROR_CODES } from "./error-codes.ts";

export function transferWindowNotFound(windowId: string) {
  return ctrError({
    code: CTR_ERROR_CODES.TRANSFER_WINDOW_NOT_FOUND,
    details: { windowId },
  });
}

export function transferWindowInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ctrError({
    code: CTR_ERROR_CODES.TRANSFER_WINDOW_INVALID_TRANSITION,
    details,
  });
}

export function transferWindowInvalidDates(
  details?: Record<string, unknown>,
) {
  return ctrError({
    code: CTR_ERROR_CODES.TRANSFER_WINDOW_INVALID_DATES,
    details,
  });
}
