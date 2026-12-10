import { hrError } from "./error-factory.ts";
import { HR_ERROR_CODES } from "./error-codes.ts";

export function offboardingTasksNotFound(offboarding_tasksId: string) {
  return hrError({
    code: HR_ERROR_CODES.OFFBOARDING_TASKS_NOT_FOUND,
    details: { offboarding_tasksId },
  });
}

export function offboardingTasksInvalidTransition(
  details?: Record<string, unknown>,
) {
  return hrError({
    code: HR_ERROR_CODES.OFFBOARDING_TASKS_INVALID_TRANSITION,
    details,
  });
}
