import { finError } from "./error-factory.ts";
import { FIN_ERROR_CODES } from "./error-codes.ts";

export function suppliersNotFound(suppliersId: string) {
  return finError({
    code: FIN_ERROR_CODES.SUPPLIERS_NOT_FOUND,
    details: { suppliersId },
  });
}

export function suppliersInvalidTransition(
  details?: Record<string, unknown>,
) {
  return finError({
    code: FIN_ERROR_CODES.SUPPLIERS_INVALID_TRANSITION,
    details,
  });
}
