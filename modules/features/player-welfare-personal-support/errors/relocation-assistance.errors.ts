import { welfError } from "./error-factory.ts";
import { WELF_ERROR_CODES } from "./error-codes.ts";

export function relocationAssistanceNotFound(relocation_assistanceId: string) {
  return welfError({
    code: WELF_ERROR_CODES.RELOCATION_ASSISTANCE_NOT_FOUND,
    details: { relocation_assistanceId },
  });
}

export function relocationAssistanceInvalidTransition(
  details?: Record<string, unknown>,
) {
  return welfError({
    code: WELF_ERROR_CODES.RELOCATION_ASSISTANCE_INVALID_TRANSITION,
    details,
  });
}
