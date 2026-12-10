import { hrError } from "./error-factory.ts";
import { HR_ERROR_CODES } from "./error-codes.ts";

export function onboardingTasksNotFound(onboarding_tasksId: string) {
  return hrError({
    code: HR_ERROR_CODES.ONBOARDING_TASKS_NOT_FOUND,
    details: { onboarding_tasksId },
  });
}

export function onboardingTasksInvalidTransition(
  details?: Record<string, unknown>,
) {
  return hrError({
    code: HR_ERROR_CODES.ONBOARDING_TASKS_INVALID_TRANSITION,
    details,
  });
}
