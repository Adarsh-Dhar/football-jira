import { impactError } from "./error-factory.ts";
import { IMPACT_ERROR_CODES } from "./error-codes.ts";

export function workflowRunNotFound(runId: string) {
  return impactError({
    code: IMPACT_ERROR_CODES.WORKFLOW_RUN_NOT_FOUND,
    details: { runId },
  });
}

export function workflowRunInvalidStatus(from: string, to: string) {
  return impactError({
    code: IMPACT_ERROR_CODES.WORKFLOW_RUN_INVALID_STATUS,
    message: `Cannot transition workflow run from ${from} to ${to}`,
    details: { from, to },
  });
}

export function workflowRunTemplateMismatch(input: {
  runId: string;
  templateId: string;
}) {
  return impactError({
    code: IMPACT_ERROR_CODES.WORKFLOW_RUN_TEMPLATE_MISMATCH,
    details: input,
  });
}
