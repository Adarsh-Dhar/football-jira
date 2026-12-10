import { finError } from "./error-factory.ts";
import { FIN_ERROR_CODES } from "./error-codes.ts";

export function purchaseRequestsNotFound(purchase_requestsId: string) {
  return finError({
    code: FIN_ERROR_CODES.PURCHASE_REQUESTS_NOT_FOUND,
    details: { purchase_requestsId },
  });
}

export function purchaseRequestsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return finError({
    code: FIN_ERROR_CODES.PURCHASE_REQUESTS_INVALID_TRANSITION,
    details,
  });
}
