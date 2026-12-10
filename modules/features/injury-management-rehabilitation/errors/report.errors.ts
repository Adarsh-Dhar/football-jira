import { injuryError } from "./error-factory.ts";
import { INJURY_ERROR_CODES } from "./error-codes.ts";

export function reportNotFound(reportId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.REPORT_NOT_FOUND,
    details: { reportId },
  });
}

export function reportInvalidTransition(
  details?: Record<string, unknown>,
) {
  return injuryError({
    code: INJURY_ERROR_CODES.REPORT_INVALID_TRANSITION,
    details,
  });
}

export function reportInvalidPeriod(
  details?: Record<string, unknown>,
) {
  return injuryError({
    code: INJURY_ERROR_CODES.REPORT_PERIOD_INVALID,
    details,
  });
}
