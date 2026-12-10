import { accomError } from "./error-factory.ts";
import { ACCOM_ERROR_CODES } from "./error-codes.ts";

export function relocationTasksNotFound(relocation_tasksId: string) {
  return accomError({
    code: ACCOM_ERROR_CODES.RELOCATION_TASKS_NOT_FOUND,
    details: { relocation_tasksId },
  });
}

export function relocationTasksInvalidTransition(
  details?: Record<string, unknown>,
) {
  return accomError({
    code: ACCOM_ERROR_CODES.RELOCATION_TASKS_INVALID_TRANSITION,
    details,
  });
}
