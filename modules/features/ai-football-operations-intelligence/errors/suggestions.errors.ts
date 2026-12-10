import { aiopsError } from "./error-factory.ts";
import { AIOPS_ERROR_CODES } from "./error-codes.ts";

export function suggestionsNotFound(suggestionsId: string) {
  return aiopsError({
    code: AIOPS_ERROR_CODES.SUGGESTIONS_NOT_FOUND,
    details: { suggestionsId },
  });
}

export function suggestionsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return aiopsError({
    code: AIOPS_ERROR_CODES.SUGGESTIONS_INVALID_TRANSITION,
    details,
  });
}
