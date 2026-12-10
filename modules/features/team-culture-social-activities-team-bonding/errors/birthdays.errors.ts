import { cultureError } from "./error-factory.ts";
import { CULTURE_ERROR_CODES } from "./error-codes.ts";

export function birthdaysNotFound(birthdaysId: string) {
  return cultureError({
    code: CULTURE_ERROR_CODES.BIRTHDAYS_NOT_FOUND,
    details: { birthdaysId },
  });
}
