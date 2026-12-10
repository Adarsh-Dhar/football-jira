import { perfError } from "./error-factory.ts";
import { PERF_ERROR_CODES } from "./error-codes.ts";

export function fitnessTestNotFound(fitnessTestId: string) {
  return perfError({
    code: PERF_ERROR_CODES.FITNESS_TEST_NOT_FOUND,
    details: { fitnessTestId },
  });
}

export function fitnessTestInvalidTransition(
  details?: Record<string, unknown>,
) {
  return perfError({
    code: PERF_ERROR_CODES.FITNESS_TEST_INVALID_TRANSITION,
    details,
  });
}
