import { aiopsError } from "./error-factory.ts";
import { AIOPS_ERROR_CODES } from "./error-codes.ts";

export function agentsNotFound(agentsId: string) {
  return aiopsError({
    code: AIOPS_ERROR_CODES.AGENTS_NOT_FOUND,
    details: { agentsId },
  });
}

export function agentsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return aiopsError({
    code: AIOPS_ERROR_CODES.AGENTS_INVALID_TRANSITION,
    details,
  });
}
