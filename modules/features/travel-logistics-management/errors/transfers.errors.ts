import { logiError } from "./error-factory.ts";
import { LOGI_ERROR_CODES } from "./error-codes.ts";

export function transfersNotFound(transfersId: string) {
  return logiError({
    code: LOGI_ERROR_CODES.TRANSFERS_NOT_FOUND,
    details: { transfersId },
  });
}

export function transfersInvalidTransition(
  details?: Record<string, unknown>,
) {
  return logiError({
    code: LOGI_ERROR_CODES.TRANSFERS_INVALID_TRANSITION,
    details,
  });
}
