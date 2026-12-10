import { mktgError } from "./error-factory.ts";
import { MKTG_ERROR_CODES } from "./error-codes.ts";

export function contentItemsNotFound(content_itemsId: string) {
  return mktgError({
    code: MKTG_ERROR_CODES.CONTENT_ITEMS_NOT_FOUND,
    details: { content_itemsId },
  });
}

export function contentItemsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return mktgError({
    code: MKTG_ERROR_CODES.CONTENT_ITEMS_INVALID_TRANSITION,
    details,
  });
}
