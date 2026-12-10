import { commandCentreError } from "./error-factory.ts";
import { COMMAND_CENTRE_ERROR_CODES } from "./error-codes.ts";

export function kpiNotFound(kpiId: string) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.KPI_NOT_FOUND,
    details: { kpiId },
  });
}

export function invalidKpiTransition(from: string, to?: string) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.KPI_INVALID_TRANSITION,
    message: to
      ? `Cannot transition KPI from '${from}' to '${to}'`
      : `Cannot update a KPI in status '${from}'`,
    details: { from, to },
  });
}

export function invalidKpiValue(message: string) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.KPI_INVALID_VALUE,
    message,
  });
}
