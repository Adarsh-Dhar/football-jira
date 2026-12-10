import { hrError } from "./error-factory.ts";
import { HR_ERROR_CODES } from "./error-codes.ts";

export function departmentTransfersNotFound(department_transfersId: string) {
  return hrError({
    code: HR_ERROR_CODES.DEPARTMENT_TRANSFERS_NOT_FOUND,
    details: { department_transfersId },
  });
}

export function departmentTransfersInvalidTransition(
  details?: Record<string, unknown>,
) {
  return hrError({
    code: HR_ERROR_CODES.DEPARTMENT_TRANSFERS_INVALID_TRANSITION,
    details,
  });
}
