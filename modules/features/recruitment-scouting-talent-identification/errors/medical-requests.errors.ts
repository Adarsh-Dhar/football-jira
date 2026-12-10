import { recruitError } from "./error-factory.ts";
import { RECRUIT_ERROR_CODES } from "./error-codes.ts";

export function medicalRequestsNotFound(medical_requestsId: string) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.MEDICAL_REQUESTS_NOT_FOUND,
    details: { medical_requestsId },
  });
}

export function medicalRequestsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.MEDICAL_REQUESTS_INVALID_TRANSITION,
    details,
  });
}
