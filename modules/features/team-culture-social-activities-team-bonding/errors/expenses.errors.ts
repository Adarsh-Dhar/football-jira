import { cultureError } from "./error-factory.ts";
import { CULTURE_ERROR_CODES } from "./error-codes.ts";

export function expensesNotFound(expensesId: string) {
  return cultureError({
    code: CULTURE_ERROR_CODES.EXPENSES_NOT_FOUND,
    details: { expensesId },
  });
}
