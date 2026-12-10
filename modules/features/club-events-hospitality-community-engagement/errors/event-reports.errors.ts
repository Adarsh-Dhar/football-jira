import { ceventError } from "./error-factory.ts";
import { CEVENT_ERROR_CODES } from "./error-codes.ts";

export function eventReportsNotFound(event_reportsId: string) {
  return ceventError({
    code: CEVENT_ERROR_CODES.EVENT_REPORTS_NOT_FOUND,
    details: { event_reportsId },
  });
}

export function eventReportsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ceventError({
    code: CEVENT_ERROR_CODES.EVENT_REPORTS_INVALID_TRANSITION,
    details,
  });
}
