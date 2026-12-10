import { discError } from "./error-factory.ts";
import { DISC_ERROR_CODES } from "./error-codes.ts";

export function categoriesNotFound(categoriesId: string) {
  return discError({
    code: DISC_ERROR_CODES.CATEGORIES_NOT_FOUND,
    details: { categoriesId },
  });
}

export function categoriesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return discError({
    code: DISC_ERROR_CODES.CATEGORIES_INVALID_TRANSITION,
    details,
  });
}
