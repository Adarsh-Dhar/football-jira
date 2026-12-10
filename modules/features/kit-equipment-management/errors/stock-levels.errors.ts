import { kitError } from "./error-factory.ts";
import { KIT_ERROR_CODES } from "./error-codes.ts";

export function stockLevelsNotFound(stock_levelsId: string) {
  return kitError({
    code: KIT_ERROR_CODES.STOCK_LEVELS_NOT_FOUND,
    details: { stock_levelsId },
  });
}
