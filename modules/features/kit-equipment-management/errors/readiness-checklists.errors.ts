import { kitError } from "./error-factory.ts";
import { KIT_ERROR_CODES } from "./error-codes.ts";

export function readinessChecklistsNotFound(readiness_checklistsId: string) {
  return kitError({
    code: KIT_ERROR_CODES.READINESS_CHECKLISTS_NOT_FOUND,
    details: { readiness_checklistsId },
  });
}

export function readinessChecklistsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return kitError({
    code: KIT_ERROR_CODES.READINESS_CHECKLISTS_INVALID_TRANSITION,
    details,
  });
}
