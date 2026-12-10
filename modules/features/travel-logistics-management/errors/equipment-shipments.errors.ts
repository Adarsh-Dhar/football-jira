import { logiError } from "./error-factory.ts";
import { LOGI_ERROR_CODES } from "./error-codes.ts";

export function equipmentShipmentsNotFound(equipment_shipmentsId: string) {
  return logiError({
    code: LOGI_ERROR_CODES.EQUIPMENT_SHIPMENTS_NOT_FOUND,
    details: { equipment_shipmentsId },
  });
}

export function equipmentShipmentsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return logiError({
    code: LOGI_ERROR_CODES.EQUIPMENT_SHIPMENTS_INVALID_TRANSITION,
    details,
  });
}
