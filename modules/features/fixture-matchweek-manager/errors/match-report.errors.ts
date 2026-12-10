import { fixtureError } from "./error-factory.ts";
import { FIXTURE_ERROR_CODES } from "./error-codes.ts";

export function matchReportNotFound(reportId: string) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.MATCH_REPORT_NOT_FOUND,
    details: { reportId },
  });
}

export function matchReportInvalidTransition(
  details?: Record<string, unknown>,
) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.MATCH_REPORT_INVALID_TRANSITION,
    details,
  });
}

export function matchReportFixtureNotReady(
  details?: Record<string, unknown>,
) {
  return fixtureError({
    code: FIXTURE_ERROR_CODES.MATCH_REPORT_FIXTURE_NOT_READY,
    details,
  });
}
