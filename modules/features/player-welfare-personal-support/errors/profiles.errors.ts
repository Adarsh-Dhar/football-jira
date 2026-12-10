import { welfError } from "./error-factory.ts";
import { WELF_ERROR_CODES } from "./error-codes.ts";

export function profilesNotFound(profilesId: string) {
  return welfError({
    code: WELF_ERROR_CODES.PROFILES_NOT_FOUND,
    details: { profilesId },
  });
}

export function profilesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return welfError({
    code: WELF_ERROR_CODES.PROFILES_INVALID_TRANSITION,
    details,
  });
}
