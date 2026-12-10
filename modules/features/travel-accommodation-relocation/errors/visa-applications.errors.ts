import { accomError } from "./error-factory.ts";
import { ACCOM_ERROR_CODES } from "./error-codes.ts";

export function visaApplicationsNotFound(visa_applicationsId: string) {
  return accomError({
    code: ACCOM_ERROR_CODES.VISA_APPLICATIONS_NOT_FOUND,
    details: { visa_applicationsId },
  });
}

export function visaApplicationsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return accomError({
    code: ACCOM_ERROR_CODES.VISA_APPLICATIONS_INVALID_TRANSITION,
    details,
  });
}
