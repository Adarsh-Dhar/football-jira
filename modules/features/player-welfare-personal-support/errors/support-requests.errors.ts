import { welfError } from "./error-factory.ts";
import { WELF_ERROR_CODES } from "./error-codes.ts";

export function supportRequestsNotFound(support_requestsId: string) {
  return welfError({
    code: WELF_ERROR_CODES.SUPPORT_REQUESTS_NOT_FOUND,
    details: { support_requestsId },
  });
}

export function supportRequestsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return welfError({
    code: WELF_ERROR_CODES.SUPPORT_REQUESTS_INVALID_TRANSITION,
    details,
  });
}
