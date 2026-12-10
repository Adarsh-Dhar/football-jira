import { perfError } from "./error-factory.ts";
import { PERF_ERROR_CODES } from "./error-codes.ts";

export function workloadAlertNotFound(workloadAlertId: string) {
  return perfError({
    code: PERF_ERROR_CODES.WORKLOAD_ALERT_NOT_FOUND,
    details: { workloadAlertId },
  });
}

export function workloadAlertInvalidTransition(
  details?: Record<string, unknown>,
) {
  return perfError({
    code: PERF_ERROR_CODES.WORKLOAD_ALERT_INVALID_TRANSITION,
    details,
  });
}
