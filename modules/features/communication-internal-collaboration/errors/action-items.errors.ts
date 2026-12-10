import { commsError } from "./error-factory.ts";
import { COMMS_ERROR_CODES } from "./error-codes.ts";

export function actionItemsNotFound(action_itemsId: string) {
  return commsError({
    code: COMMS_ERROR_CODES.ACTION_ITEMS_NOT_FOUND,
    details: { action_itemsId },
  });
}

export function actionItemsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return commsError({
    code: COMMS_ERROR_CODES.ACTION_ITEMS_INVALID_TRANSITION,
    details,
  });
}
