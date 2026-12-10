import { nutrError } from "./error-factory.ts";
import { NUTR_ERROR_CODES } from "./error-codes.ts";

export function cateringOrdersNotFound(catering_ordersId: string) {
  return nutrError({
    code: NUTR_ERROR_CODES.CATERING_ORDERS_NOT_FOUND,
    details: { catering_ordersId },
  });
}

export function cateringOrdersInvalidTransition(
  details?: Record<string, unknown>,
) {
  return nutrError({
    code: NUTR_ERROR_CODES.CATERING_ORDERS_INVALID_TRANSITION,
    details,
  });
}
