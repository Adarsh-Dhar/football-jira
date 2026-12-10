import { recruitError } from "./error-factory.ts";
import { RECRUIT_ERROR_CODES } from "./error-codes.ts";

export function dueDiligenceNotFound(due_diligenceId: string) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.DUE_DILIGENCE_NOT_FOUND,
    details: { due_diligenceId },
  });
}

export function dueDiligenceInvalidTransition(
  details?: Record<string, unknown>,
) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.DUE_DILIGENCE_INVALID_TRANSITION,
    details,
  });
}
