import { kitError } from "./error-factory.ts";
import { KIT_ERROR_CODES } from "./error-codes.ts";

export function itemsNotFound(itemsId: string) {
  return kitError({
    code: KIT_ERROR_CODES.ITEMS_NOT_FOUND,
    details: { itemsId },
  });
}

export function itemsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return kitError({
    code: KIT_ERROR_CODES.ITEMS_INVALID_TRANSITION,
    details,
  });
}
