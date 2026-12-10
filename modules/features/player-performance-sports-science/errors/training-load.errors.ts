import { perfError } from "./error-factory.ts";
import { PERF_ERROR_CODES } from "./error-codes.ts";

export function trainingLoadNotFound(trainingLoadId: string) {
  return perfError({
    code: PERF_ERROR_CODES.TRAINING_LOAD_NOT_FOUND,
    details: { trainingLoadId },
  });
}
