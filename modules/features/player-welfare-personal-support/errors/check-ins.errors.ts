import { welfError } from "./error-factory.ts";
import { WELF_ERROR_CODES } from "./error-codes.ts";

export function checkInsNotFound(check_insId: string) {
  return welfError({
    code: WELF_ERROR_CODES.CHECK_INS_NOT_FOUND,
    details: { check_insId },
  });
}

export function checkInsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return welfError({
    code: WELF_ERROR_CODES.CHECK_INS_INVALID_TRANSITION,
    details,
  });
}
