import { logiError } from "./error-factory.ts";
import { LOGI_ERROR_CODES } from "./error-codes.ts";

export function travelDocumentsNotFound(travel_documentsId: string) {
  return logiError({
    code: LOGI_ERROR_CODES.TRAVEL_DOCUMENTS_NOT_FOUND,
    details: { travel_documentsId },
  });
}

export function travelDocumentsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return logiError({
    code: LOGI_ERROR_CODES.TRAVEL_DOCUMENTS_INVALID_TRANSITION,
    details,
  });
}
