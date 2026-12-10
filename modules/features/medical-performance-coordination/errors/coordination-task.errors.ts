import { medpError } from "./error-factory.ts";
import { MEDP_ERROR_CODES } from "./error-codes.ts";

export function coordinationTaskNotFound(taskId: string) {
  return medpError({
    code: MEDP_ERROR_CODES.COORDINATION_TASK_NOT_FOUND,
    details: { taskId },
  });
}

export function coordinationTaskInvalidTransition(
  details?: Record<string, unknown>,
) {
  return medpError({
    code: MEDP_ERROR_CODES.COORDINATION_TASK_INVALID_TRANSITION,
    details,
  });
}
