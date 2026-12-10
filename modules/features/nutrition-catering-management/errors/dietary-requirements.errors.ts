import { nutrError } from "./error-factory.ts";
import { NUTR_ERROR_CODES } from "./error-codes.ts";

export function dietaryRequirementsNotFound(dietary_requirementsId: string) {
  return nutrError({
    code: NUTR_ERROR_CODES.DIETARY_REQUIREMENTS_NOT_FOUND,
    details: { dietary_requirementsId },
  });
}
