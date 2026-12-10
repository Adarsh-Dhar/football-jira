import { ceventError } from "./error-factory.ts";
import { CEVENT_ERROR_CODES } from "./error-codes.ts";

export function expenditureNotFound(expenditureId: string) {
  return ceventError({
    code: CEVENT_ERROR_CODES.EXPENDITURE_NOT_FOUND,
    details: { expenditureId },
  });
}
