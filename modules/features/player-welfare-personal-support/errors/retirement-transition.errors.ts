import { welfError } from "./error-factory.ts";
import { WELF_ERROR_CODES } from "./error-codes.ts";

export function retirementTransitionNotFound(retirement_transitionId: string) {
  return welfError({
    code: WELF_ERROR_CODES.RETIREMENT_TRANSITION_NOT_FOUND,
    details: { retirement_transitionId },
  });
}

export function retirementTransitionInvalidTransition(
  details?: Record<string, unknown>,
) {
  return welfError({
    code: WELF_ERROR_CODES.RETIREMENT_TRANSITION_INVALID_TRANSITION,
    details,
  });
}
