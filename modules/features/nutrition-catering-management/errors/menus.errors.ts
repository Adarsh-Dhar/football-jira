import { nutrError } from "./error-factory.ts";
import { NUTR_ERROR_CODES } from "./error-codes.ts";

export function menusNotFound(menusId: string) {
  return nutrError({
    code: NUTR_ERROR_CODES.MENUS_NOT_FOUND,
    details: { menusId },
  });
}

export function menusInvalidTransition(
  details?: Record<string, unknown>,
) {
  return nutrError({
    code: NUTR_ERROR_CODES.MENUS_INVALID_TRANSITION,
    details,
  });
}
