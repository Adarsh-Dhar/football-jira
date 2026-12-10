import { govError } from "./error-factory.ts";
import { GOV_ERROR_CODES } from "./error-codes.ts";

export function boardReportsNotFound(board_reportsId: string) {
  return govError({
    code: GOV_ERROR_CODES.BOARD_REPORTS_NOT_FOUND,
    details: { board_reportsId },
  });
}

export function boardReportsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return govError({
    code: GOV_ERROR_CODES.BOARD_REPORTS_INVALID_TRANSITION,
    details,
  });
}
