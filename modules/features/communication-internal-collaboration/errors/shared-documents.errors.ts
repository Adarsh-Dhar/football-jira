import { commsError } from "./error-factory.ts";
import { COMMS_ERROR_CODES } from "./error-codes.ts";

export function sharedDocumentsNotFound(shared_documentsId: string) {
  return commsError({
    code: COMMS_ERROR_CODES.SHARED_DOCUMENTS_NOT_FOUND,
    details: { shared_documentsId },
  });
}

export function sharedDocumentsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return commsError({
    code: COMMS_ERROR_CODES.SHARED_DOCUMENTS_INVALID_TRANSITION,
    details,
  });
}
