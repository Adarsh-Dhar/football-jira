import { facError } from "./error-factory.ts";
import { FAC_ERROR_CODES } from "./error-codes.ts";

export function maintenanceSchedulesNotFound(maintenance_schedulesId: string) {
  return facError({
    code: FAC_ERROR_CODES.MAINTENANCE_SCHEDULES_NOT_FOUND,
    details: { maintenance_schedulesId },
  });
}

export function maintenanceSchedulesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return facError({
    code: FAC_ERROR_CODES.MAINTENANCE_SCHEDULES_INVALID_TRANSITION,
    details,
  });
}
