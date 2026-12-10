import { welfError } from "./error-factory.ts";
import { WELF_ERROR_CODES } from "./error-codes.ts";

export function workloadConcernsNotFound(workload_concernsId: string) {
  return welfError({
    code: WELF_ERROR_CODES.WORKLOAD_CONCERNS_NOT_FOUND,
    details: { workload_concernsId },
  });
}

export function workloadConcernsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return welfError({
    code: WELF_ERROR_CODES.WORKLOAD_CONCERNS_INVALID_TRANSITION,
    details,
  });
}
