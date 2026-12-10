import { perfError } from "./error-factory.ts";
import { PERF_ERROR_CODES } from "./error-codes.ts";

export function fitnessResultNotFound(fitnessResultId: string) {
  return perfError({
    code: PERF_ERROR_CODES.FITNESS_RESULT_NOT_FOUND,
    details: { fitnessResultId },
  });
}

export function fitnessResultTestNotFound(testId: string) {
  return perfError({
    code: PERF_ERROR_CODES.FITNESS_RESULT_TEST_NOT_FOUND,
    details: { testId },
  });
}
