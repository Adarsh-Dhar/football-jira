import { sopError } from "./error-factory.ts";
import { SOP_ERROR_CODES } from "./error-codes.ts";

export function checklistsNotFound(checklistsId: string) {
  return sopError({
    code: SOP_ERROR_CODES.CHECKLISTS_NOT_FOUND,
    details: { checklistsId },
  });
}

export function checklistsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return sopError({
    code: SOP_ERROR_CODES.CHECKLISTS_INVALID_TRANSITION,
    details,
  });
}
