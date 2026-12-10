import { compError } from "./error-factory.ts";
import { COMP_ERROR_CODES } from "./error-codes.ts";

export function matchDocumentsNotFound(match_documentsId: string) {
  return compError({
    code: COMP_ERROR_CODES.MATCH_DOCUMENTS_NOT_FOUND,
    details: { match_documentsId },
  });
}

export function matchDocumentsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return compError({
    code: COMP_ERROR_CODES.MATCH_DOCUMENTS_INVALID_TRANSITION,
    details,
  });
}
