import { welfError } from "./error-factory.ts";
import { WELF_ERROR_CODES } from "./error-codes.ts";

export function familySupportNotFound(family_supportId: string) {
  return welfError({
    code: WELF_ERROR_CODES.FAMILY_SUPPORT_NOT_FOUND,
    details: { family_supportId },
  });
}

export function familySupportInvalidTransition(
  details?: Record<string, unknown>,
) {
  return welfError({
    code: WELF_ERROR_CODES.FAMILY_SUPPORT_INVALID_TRANSITION,
    details,
  });
}
