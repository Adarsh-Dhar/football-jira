import { ctrError } from "./error-factory.ts";
import { CTR_ERROR_CODES } from "./error-codes.ts";

export function contractNotFound(contractId: string) {
  return ctrError({
    code: CTR_ERROR_CODES.CONTRACT_NOT_FOUND,
    details: { contractId },
  });
}

export function contractInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ctrError({
    code: CTR_ERROR_CODES.CONTRACT_INVALID_TRANSITION,
    details,
  });
}
