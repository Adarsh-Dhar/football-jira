import { fixtureError } from "./error-factory.ts";
import { FIXTURE_ERROR_CODES } from "./error-codes.ts";

export function matchweekTaskNotFound(taskId: string) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.MATCHWEEK_TASK_NOT_FOUND,
    details: { taskId },
  });
}

export function matchweekTaskInvalidStatus(
  details?: Record<string, unknown>,
) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.MATCHWEEK_TASK_INVALID_STATUS,
    details,
  });
}
