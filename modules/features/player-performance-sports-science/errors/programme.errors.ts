import { perfError } from "./error-factory.ts";
import { PERF_ERROR_CODES } from "./error-codes.ts";

export function programmeNotFound(programmeId: string) {
  return perfError({
    code: PERF_ERROR_CODES.PROGRAMME_NOT_FOUND,
    details: { programmeId },
  });
}

export function programmeInvalidTransition(
  details?: Record<string, unknown>,
) {
  return perfError({
    code: PERF_ERROR_CODES.PROGRAMME_INVALID_TRANSITION,
    details,
  });
}
