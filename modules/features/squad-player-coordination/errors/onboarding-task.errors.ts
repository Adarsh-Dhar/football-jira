import { squadError } from "./error-factory.ts";
import { SQUAD_ERROR_CODES } from "./error-codes.ts";

export function onboardingTaskNotFound(taskId: string) {
  return squadError({
    code: SQUAD_ERROR_CODES.ONBOARDING_TASK_NOT_FOUND,
    details: { taskId },
  });
}

export function onboardingTaskInvalidStatus(
  details?: Record<string, unknown>,
) {
  return squadError({
    code: SQUAD_ERROR_CODES.ONBOARDING_TASK_INVALID_STATUS,
    details,
  });
}

export function onboardingTaskPlayerNotFound(playerId: string) {
  return squadError({
    code: SQUAD_ERROR_CODES.ONBOARDING_TASK_PLAYER_NOT_FOUND,
    details: { playerId },
  });
}
