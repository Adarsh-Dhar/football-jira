import { welfError } from "./error-factory.ts";
import { WELF_ERROR_CODES } from "./error-codes.ts";

export function financialEducationNotFound(financial_educationId: string) {
  return welfError({
    code: WELF_ERROR_CODES.FINANCIAL_EDUCATION_NOT_FOUND,
    details: { financial_educationId },
  });
}
