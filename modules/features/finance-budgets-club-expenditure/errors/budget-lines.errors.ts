import { finError } from "./error-factory.ts";
import { FIN_ERROR_CODES } from "./error-codes.ts";

export function budgetLinesNotFound(budget_linesId: string) {
  return finError({
    code: FIN_ERROR_CODES.BUDGET_LINES_NOT_FOUND,
    details: { budget_linesId },
  });
}
