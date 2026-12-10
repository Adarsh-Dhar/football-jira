import { pprError } from "./error-factory.ts";
import { PPR_ERROR_CODES } from "./error-codes.ts";

export function statementsNotFound(statementsId: string) {
  return pprError({
    code: PPR_ERROR_CODES.STATEMENTS_NOT_FOUND,
    details: { statementsId },
  });
}

export function statementsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return pprError({
    code: PPR_ERROR_CODES.STATEMENTS_INVALID_TRANSITION,
    details,
  });
}
