import { pprError } from "./error-factory.ts";
import { PPR_ERROR_CODES } from "./error-codes.ts";

export function sponsorObligationsNotFound(sponsor_obligationsId: string) {
  return pprError({
    code: PPR_ERROR_CODES.SPONSOR_OBLIGATIONS_NOT_FOUND,
    details: { sponsor_obligationsId },
  });
}

export function sponsorObligationsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return pprError({
    code: PPR_ERROR_CODES.SPONSOR_OBLIGATIONS_INVALID_TRANSITION,
    details,
  });
}
