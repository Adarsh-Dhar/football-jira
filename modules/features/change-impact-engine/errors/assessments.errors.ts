import { impactError } from "./error-factory.ts";
import { IMPACT_ERROR_CODES } from "./error-codes.ts";

export function assessmentNotFound(assessmentId: string) {
  return impactError({
    code: IMPACT_ERROR_CODES.ASSESSMENT_NOT_FOUND,
    details: { assessmentId },
  });
}

export function assessmentInvalidStatus(
  from: string,
  to: string,
) {
  return impactError({
    code: IMPACT_ERROR_CODES.ASSESSMENT_INVALID_STATUS,
    message: `Cannot transition assessment from ${from} to ${to}`,
    details: { from, to },
  });
}

export function assessmentEventMismatch(input: {
  assessmentId: string;
  changeEventId: string;
}) {
  return impactError({
    code: IMPACT_ERROR_CODES.ASSESSMENT_EVENT_MISMATCH,
    details: input,
  });
}
