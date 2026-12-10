import { recruitError } from "./error-factory.ts";
import { RECRUIT_ERROR_CODES } from "./error-codes.ts";

export function trialsNotFound(trialsId: string) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.TRIALS_NOT_FOUND,
    details: { trialsId },
  });
}

export function trialsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.TRIALS_INVALID_TRANSITION,
    details,
  });
}
