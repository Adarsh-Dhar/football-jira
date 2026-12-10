import { relError } from "./error-factory.ts";
import { REL_ERROR_CODES } from "./error-codes.ts";

export function developmentObjectivesNotFound(development_objectivesId: string) {
  return relError({
    code: REL_ERROR_CODES.DEVELOPMENT_OBJECTIVES_NOT_FOUND,
    details: { development_objectivesId },
  });
}

export function developmentObjectivesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return relError({
    code: REL_ERROR_CODES.DEVELOPMENT_OBJECTIVES_INVALID_TRANSITION,
    details,
  });
}
