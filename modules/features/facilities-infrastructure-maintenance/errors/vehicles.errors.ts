import { facError } from "./error-factory.ts";
import { FAC_ERROR_CODES } from "./error-codes.ts";

export function vehiclesNotFound(vehiclesId: string) {
  return facError({
    code: FAC_ERROR_CODES.VEHICLES_NOT_FOUND,
    details: { vehiclesId },
  });
}

export function vehiclesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return facError({
    code: FAC_ERROR_CODES.VEHICLES_INVALID_TRANSITION,
    details,
  });
}
