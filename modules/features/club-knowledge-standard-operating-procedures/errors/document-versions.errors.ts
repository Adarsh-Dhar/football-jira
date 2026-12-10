import { sopError } from "./error-factory.ts";
import { SOP_ERROR_CODES } from "./error-codes.ts";

export function documentVersionsNotFound(document_versionsId: string) {
  return sopError({
    code: SOP_ERROR_CODES.DOCUMENT_VERSIONS_NOT_FOUND,
    details: { document_versionsId },
  });
}
