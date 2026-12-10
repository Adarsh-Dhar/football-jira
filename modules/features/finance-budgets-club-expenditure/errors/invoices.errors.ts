import { finError } from "./error-factory.ts";
import { FIN_ERROR_CODES } from "./error-codes.ts";

export function invoicesNotFound(invoicesId: string) {
  return finError({
    code: FIN_ERROR_CODES.INVOICES_NOT_FOUND,
    details: { invoicesId },
  });
}

export function invoicesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return finError({
    code: FIN_ERROR_CODES.INVOICES_INVALID_TRANSITION,
    details,
  });
}
