import { finError } from "./error-factory.ts";
import { FIN_ERROR_CODES } from "./error-codes.ts";

export function budgetsNotFound(budgetsId: string) {
  return finError({
    code: FIN_ERROR_CODES.BUDGETS_NOT_FOUND,
    details: { budgetsId },
  });
}

export function budgetsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return finError({
    code: FIN_ERROR_CODES.BUDGETS_INVALID_TRANSITION,
    details,
  });
}
