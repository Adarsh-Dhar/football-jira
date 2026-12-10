import { ctrError } from "./error-factory.ts";
import { CTR_ERROR_CODES } from "./error-codes.ts";

export function obligationNotFound(obligationId: string) {
  return ctrError({
    code: CTR_ERROR_CODES.OBLIGATION_NOT_FOUND,
    details: { obligationId },
  });
}

export function obligationInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ctrError({
    code: CTR_ERROR_CODES.OBLIGATION_INVALID_TRANSITION,
    details,
  });
}
