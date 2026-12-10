import { cultureError } from "./error-factory.ts";
import { CULTURE_ERROR_CODES } from "./error-codes.ts";

export function traditionsNotFound(traditionsId: string) {
  return cultureError({
    code: CULTURE_ERROR_CODES.TRADITIONS_NOT_FOUND,
    details: { traditionsId },
  });
}
