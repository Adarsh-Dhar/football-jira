import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function contractNotFound(contractId: string) {
  return academyError({
    code: ACADEMY_ERROR_CODES.CONTRACT_NOT_FOUND,
    details: { contractId },
  });
}

export function contractApprovalMissing(
  contractId: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.CONTRACT_APPROVAL_MISSING,
    details: { contractId },
  });
}

export function contractSignatureFailed(
  contractId: string,
  cause?: unknown,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.CONTRACT_SIGNATURE_FAILED,
    details: { contractId },
    cause,
  });
}
