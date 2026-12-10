import { mdayError } from "./error-factory.ts";
import { MDAY_ERROR_CODES } from "./error-codes.ts";

export function checklistItemsNotFound(checklist_itemsId: string) {
  return mdayError({
    code: MDAY_ERROR_CODES.CHECKLIST_ITEMS_NOT_FOUND,
    details: { checklist_itemsId },
  });
}

export function checklistItemsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return mdayError({
    code: MDAY_ERROR_CODES.CHECKLIST_ITEMS_INVALID_TRANSITION,
    details,
  });
}
