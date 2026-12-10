import { hrError } from "./error-factory.ts";
import { HR_ERROR_CODES } from "./error-codes.ts";

export function documentsNotFound(documentsId: string) {
  return hrError({
    code: HR_ERROR_CODES.DOCUMENTS_NOT_FOUND,
    details: { documentsId },
  });
}
