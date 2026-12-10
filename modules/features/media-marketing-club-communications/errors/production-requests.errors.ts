import { mktgError } from "./error-factory.ts";
import { MKTG_ERROR_CODES } from "./error-codes.ts";

export function productionRequestsNotFound(production_requestsId: string) {
  return mktgError({
    code: MKTG_ERROR_CODES.PRODUCTION_REQUESTS_NOT_FOUND,
    details: { production_requestsId },
  });
}

export function productionRequestsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return mktgError({
    code: MKTG_ERROR_CODES.PRODUCTION_REQUESTS_INVALID_TRANSITION,
    details,
  });
}
