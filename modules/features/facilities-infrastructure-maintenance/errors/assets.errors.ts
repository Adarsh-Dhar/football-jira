import { facError } from "./error-factory.ts";
import { FAC_ERROR_CODES } from "./error-codes.ts";

export function assetsNotFound(assetsId: string) {
  return facError({
    code: FAC_ERROR_CODES.ASSETS_NOT_FOUND,
    details: { assetsId },
  });
}

export function assetsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return facError({
    code: FAC_ERROR_CODES.ASSETS_INVALID_TRANSITION,
    details,
  });
}
