import { perfError } from "./error-factory.ts";
import { PERF_ERROR_CODES } from "./error-codes.ts";

export function recoveryActivityNotFound(recoveryActivityId: string) {
  return perfError({
    code: PERF_ERROR_CODES.RECOVERY_ACTIVITY_NOT_FOUND,
    details: { recoveryActivityId },
  });
}

export function recoveryActivityInvalidTransition(
  details?: Record<string, unknown>,
) {
  return perfError({
    code: PERF_ERROR_CODES.RECOVERY_ACTIVITY_INVALID_TRANSITION,
    details,
  });
}
