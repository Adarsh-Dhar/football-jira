import { compError } from "./error-factory.ts";
import { COMP_ERROR_CODES } from "./error-codes.ts";

export function appealDeadlinesNotFound(appeal_deadlinesId: string) {
  return compError({
    code: COMP_ERROR_CODES.APPEAL_DEADLINES_NOT_FOUND,
    details: { appeal_deadlinesId },
  });
}

export function appealDeadlinesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return compError({
    code: COMP_ERROR_CODES.APPEAL_DEADLINES_INVALID_TRANSITION,
    details,
  });
}
