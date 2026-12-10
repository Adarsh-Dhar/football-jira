import { mediaError } from "./error-factory.ts";
import { MEDIA_ERROR_CODES } from "./error-codes.ts";

export function statementsNotFound(statementsId: string) {
  return mediaError({
    code: MEDIA_ERROR_CODES.STATEMENTS_NOT_FOUND,
    details: { statementsId },
  });
}

export function statementsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return mediaError({
    code: MEDIA_ERROR_CODES.STATEMENTS_INVALID_TRANSITION,
    details,
  });
}
