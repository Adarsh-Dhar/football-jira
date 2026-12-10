import { impactError } from "./error-factory.ts";
import { IMPACT_ERROR_CODES } from "./error-codes.ts";

export function workflowTemplateNotFound(templateId: string) {
  return impactError({
    code: IMPACT_ERROR_CODES.WORKFLOW_TEMPLATE_NOT_FOUND,
    details: { templateId },
  });
}

export function workflowTemplateInvalidStatus(
  from: string,
  to: string,
) {
  return impactError({
    code: IMPACT_ERROR_CODES.WORKFLOW_TEMPLATE_INVALID_STATUS,
    message: `Cannot transition workflow template from ${from} to ${to}`,
    details: { from, to },
  });
}

export function workflowTemplateInactive(templateId: string) {
  return impactError({
    code: IMPACT_ERROR_CODES.WORKFLOW_TEMPLATE_INACTIVE,
    details: { templateId },
  });
}

export function workflowTemplateInvalidSteps(details?: unknown) {
  return impactError({
    code: IMPACT_ERROR_CODES.WORKFLOW_TEMPLATE_INVALID_STEPS,
    details,
  });
}
