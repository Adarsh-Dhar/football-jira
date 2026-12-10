import { cultureError } from "./error-factory.ts";
import { CULTURE_ERROR_CODES } from "./error-codes.ts";

export function socialBudgetsNotFound(social_budgetsId: string) {
  return cultureError({
    code: CULTURE_ERROR_CODES.SOCIAL_BUDGETS_NOT_FOUND,
    details: { social_budgetsId },
  });
}
