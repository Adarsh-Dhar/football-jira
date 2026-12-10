import { compError } from "./error-factory.ts";
import { COMP_ERROR_CODES } from "./error-codes.ts";

export function deadlinesNotFound(deadlinesId: string) {
  return compError({
    code: COMP_ERROR_CODES.DEADLINES_NOT_FOUND,
    details: { deadlinesId },
  });
}

export function deadlinesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return compError({
    code: COMP_ERROR_CODES.DEADLINES_INVALID_TRANSITION,
    details,
  });
}
