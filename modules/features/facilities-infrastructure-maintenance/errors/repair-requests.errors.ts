import { facError } from "./error-factory.ts";
import { FAC_ERROR_CODES } from "./error-codes.ts";

export function repairRequestsNotFound(repair_requestsId: string) {
  return facError({
    code: FAC_ERROR_CODES.REPAIR_REQUESTS_NOT_FOUND,
    details: { repair_requestsId },
  });
}

export function repairRequestsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return facError({
    code: FAC_ERROR_CODES.REPAIR_REQUESTS_INVALID_TRANSITION,
    details,
  });
}
