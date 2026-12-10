import { sopError } from "./error-factory.ts";
import { SOP_ERROR_CODES } from "./error-codes.ts";

export function documentsNotFound(documentsId: string) {
  return sopError({
    code: SOP_ERROR_CODES.DOCUMENTS_NOT_FOUND,
    details: { documentsId },
  });
}

export function documentsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return sopError({
    code: SOP_ERROR_CODES.DOCUMENTS_INVALID_TRANSITION,
    details,
  });
}
