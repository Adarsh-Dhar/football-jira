import { kitError } from "./error-factory.ts";
import { KIT_ERROR_CODES } from "./error-codes.ts";

export function ordersNotFound(ordersId: string) {
  return kitError({
    code: KIT_ERROR_CODES.ORDERS_NOT_FOUND,
    details: { ordersId },
  });
}

export function ordersInvalidTransition(
  details?: Record<string, unknown>,
) {
  return kitError({
    code: KIT_ERROR_CODES.ORDERS_INVALID_TRANSITION,
    details,
  });
}
