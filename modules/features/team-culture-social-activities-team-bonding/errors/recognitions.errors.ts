import { cultureError } from "./error-factory.ts";
import { CULTURE_ERROR_CODES } from "./error-codes.ts";

export function recognitionsNotFound(recognitionsId: string) {
  return cultureError({
    code: CULTURE_ERROR_CODES.RECOGNITIONS_NOT_FOUND,
    details: { recognitionsId },
  });
}
