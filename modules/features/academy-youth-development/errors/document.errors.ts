import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function documentNotFound(documentId: string) {
  return academyError({
    code: ACADEMY_ERROR_CODES.DOCUMENT_NOT_FOUND,
    details: { documentId },
  });
}

export function invalidDocument(
  reason: string,
  details?: Record<string, unknown>,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.DOCUMENT_INVALID,
    message: `Invalid document: ${reason}`,
    details,
  });
}

export function documentUploadTooLarge(
  sizeBytes: number,
  maxBytes: number,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.DOCUMENT_UPLOAD_TOO_LARGE,
    details: { sizeBytes, maxBytes },
  });
}

export function documentVerificationFailed(
  documentId: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.DOCUMENT_VERIFICATION_FAILED,
    details: { documentId },
  });
}

export function documentExpired(documentId: string) {
  return academyError({
    code: ACADEMY_ERROR_CODES.DOCUMENT_EXPIRED,
    details: { documentId },
  });
}
