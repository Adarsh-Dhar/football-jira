import { medpError } from "./error-factory.ts";
import { MEDP_ERROR_CODES } from "./error-codes.ts";

export function supplyNotFound(supplyId: string) {
  return medpError({
    code: MEDP_ERROR_CODES.SUPPLY_NOT_FOUND,
    details: { supplyId },
  });
}

export function supplyInvalidQuantity(
  details?: Record<string, unknown>,
) {
  return medpError({
    code: MEDP_ERROR_CODES.SUPPLY_INVALID_QUANTITY,
    details,
  });
}
