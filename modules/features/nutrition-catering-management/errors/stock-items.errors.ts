import { nutrError } from "./error-factory.ts";
import { NUTR_ERROR_CODES } from "./error-codes.ts";

export function stockItemsNotFound(stock_itemsId: string) {
  return nutrError({
    code: NUTR_ERROR_CODES.STOCK_ITEMS_NOT_FOUND,
    details: { stock_itemsId },
  });
}
