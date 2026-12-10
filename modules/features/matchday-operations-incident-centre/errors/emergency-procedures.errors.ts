import { mdayError } from "./error-factory.ts";
import { MDAY_ERROR_CODES } from "./error-codes.ts";

export function emergencyProceduresNotFound(emergency_proceduresId: string) {
  return mdayError({
    code: MDAY_ERROR_CODES.EMERGENCY_PROCEDURES_NOT_FOUND,
    details: { emergency_proceduresId },
  });
}

export function emergencyProceduresInvalidTransition(
  details?: Record<string, unknown>,
) {
  return mdayError({
    code: MDAY_ERROR_CODES.EMERGENCY_PROCEDURES_INVALID_TRANSITION,
    details,
  });
}
