import { welfError } from "./error-factory.ts";
import { WELF_ERROR_CODES } from "./error-codes.ts";

export function languageSupportNotFound(language_supportId: string) {
  return welfError({
    code: WELF_ERROR_CODES.LANGUAGE_SUPPORT_NOT_FOUND,
    details: { language_supportId },
  });
}

export function languageSupportInvalidTransition(
  details?: Record<string, unknown>,
) {
  return welfError({
    code: WELF_ERROR_CODES.LANGUAGE_SUPPORT_INVALID_TRANSITION,
    details,
  });
}
