import { hrError } from "./error-factory.ts";
import { HR_ERROR_CODES } from "./error-codes.ts";

export function leaveRequestsNotFound(leave_requestsId: string) {
  return hrError({
    code: HR_ERROR_CODES.LEAVE_REQUESTS_NOT_FOUND,
    details: { leave_requestsId },
  });
}

export function leaveRequestsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return hrError({
    code: HR_ERROR_CODES.LEAVE_REQUESTS_INVALID_TRANSITION,
    details,
  });
}
