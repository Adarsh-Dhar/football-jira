import { impactError } from "./error-factory.ts";
import { IMPACT_ERROR_CODES } from "./error-codes.ts";

export function affectedModuleNotFound(moduleId: string) {
  return impactError({
    code: IMPACT_ERROR_CODES.AFFECTED_MODULE_NOT_FOUND,
    details: { moduleId },
  });
}

export function affectedModuleInvalidStatus(
  from: string,
  to: string,
) {
  return impactError({
    code: IMPACT_ERROR_CODES.AFFECTED_MODULE_INVALID_STATUS,
    message: `Cannot transition affected module from ${from} to ${to}`,
    details: { from, to },
  });
}

export function affectedModuleAssessmentMismatch(input: {
  moduleId: string;
  assessmentId: string;
}) {
  return impactError({
    code: IMPACT_ERROR_CODES.AFFECTED_MODULE_ASSESSMENT_MISMATCH,
    details: input,
  });
}
