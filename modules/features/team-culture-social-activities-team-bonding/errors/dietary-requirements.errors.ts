import { cultureError } from "./error-factory.ts";
import { CULTURE_ERROR_CODES } from "./error-codes.ts";

export function dietaryRequirementsNotFound(dietary_requirementsId: string) {
  return cultureError({
    code: CULTURE_ERROR_CODES.DIETARY_REQUIREMENTS_NOT_FOUND,
    details: { dietary_requirementsId },
  });
}
