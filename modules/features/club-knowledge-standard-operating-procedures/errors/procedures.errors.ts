import { sopError } from "./error-factory.ts";
import { SOP_ERROR_CODES } from "./error-codes.ts";

export function proceduresNotFound(proceduresId: string) {
  return sopError({
    code: SOP_ERROR_CODES.PROCEDURES_NOT_FOUND,
    details: { proceduresId },
  });
}

export function proceduresInvalidTransition(
  details?: Record<string, unknown>,
) {
  return sopError({
    code: SOP_ERROR_CODES.PROCEDURES_INVALID_TRANSITION,
    details,
  });
}
