import { ctrError } from "./error-factory.ts";
import { CTR_ERROR_CODES } from "./error-codes.ts";

export function transferNotFound(transferId: string) {
  return ctrError({
    code: CTR_ERROR_CODES.TRANSFER_NOT_FOUND,
    details: { transferId },
  });
}

export function transferInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ctrError({
    code: CTR_ERROR_CODES.TRANSFER_INVALID_TRANSITION,
    details,
  });
}
