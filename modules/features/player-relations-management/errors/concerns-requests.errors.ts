import { relError } from "./error-factory.ts";
import { REL_ERROR_CODES } from "./error-codes.ts";

export function concernsRequestsNotFound(concerns_requestsId: string) {
  return relError({
    code: REL_ERROR_CODES.CONCERNS_REQUESTS_NOT_FOUND,
    details: { concerns_requestsId },
  });
}

export function concernsRequestsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return relError({
    code: REL_ERROR_CODES.CONCERNS_REQUESTS_INVALID_TRANSITION,
    details,
  });
}
