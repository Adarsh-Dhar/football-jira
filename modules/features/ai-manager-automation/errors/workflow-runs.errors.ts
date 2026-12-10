import { automError } from "./error-factory.ts";
import { AUTOM_ERROR_CODES } from "./error-codes.ts";

export function workflowRunsNotFound(workflow_runsId: string) {
  return automError({
    code: AUTOM_ERROR_CODES.WORKFLOW_RUNS_NOT_FOUND,
    details: { workflow_runsId },
  });
}

export function workflowRunsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return automError({
    code: AUTOM_ERROR_CODES.WORKFLOW_RUNS_INVALID_TRANSITION,
    details,
  });
}
