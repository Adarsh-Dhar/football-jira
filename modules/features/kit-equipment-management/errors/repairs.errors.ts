import { kitError } from "./error-factory.ts";
import { KIT_ERROR_CODES } from "./error-codes.ts";

export function repairsNotFound(repairsId: string) {
  return kitError({
    code: KIT_ERROR_CODES.REPAIRS_NOT_FOUND,
    details: { repairsId },
  });
}

export function repairsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return kitError({
    code: KIT_ERROR_CODES.REPAIRS_INVALID_TRANSITION,
    details,
  });
}
