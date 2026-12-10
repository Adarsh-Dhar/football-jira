import { perfError } from "./error-factory.ts";
import { PERF_ERROR_CODES } from "./error-codes.ts";

export function objectiveNotFound(objectiveId: string) {
  return perfError({
    code: PERF_ERROR_CODES.OBJECTIVE_NOT_FOUND,
    details: { objectiveId },
  });
}

export function objectiveInvalidTransition(
  details?: Record<string, unknown>,
) {
  return perfError({
    code: PERF_ERROR_CODES.OBJECTIVE_INVALID_TRANSITION,
    details,
  });
}
