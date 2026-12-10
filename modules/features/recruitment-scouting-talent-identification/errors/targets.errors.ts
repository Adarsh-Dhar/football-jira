import { recruitError } from "./error-factory.ts";
import { RECRUIT_ERROR_CODES } from "./error-codes.ts";

export function targetsNotFound(targetsId: string) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.TARGETS_NOT_FOUND,
    details: { targetsId },
  });
}

export function targetsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.TARGETS_INVALID_TRANSITION,
    details,
  });
}
