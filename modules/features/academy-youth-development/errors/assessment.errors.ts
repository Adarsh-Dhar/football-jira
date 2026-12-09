import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function assessmentNotFound(
  assessmentId: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.ASSESSMENT_NOT_FOUND,
    details: { assessmentId },
  });
}

export function assessmentTemplateUnavailable(
  templateId: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.ASSESSMENT_TEMPLATE_UNAVAILABLE,
    details: { templateId },
  });
}

export function assessmentMissingAssessor(
  assessmentId: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.ASSESSMENT_MISSING_ASSESSOR,
    details: { assessmentId },
  });
}
