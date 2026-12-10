import { commandCentreError } from "./error-factory.ts";
import { COMMAND_CENTRE_ERROR_CODES } from "./error-codes.ts";

export function reportNotFound(reportId: string) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.REPORT_NOT_FOUND,
    details: { reportId },
  });
}

export function invalidReportTransition(from: string, to?: string) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.REPORT_INVALID_TRANSITION,
    message: to
      ? `Cannot transition report from '${from}' to '${to}'`
      : `Cannot update a report in status '${from}'`,
    details: { from, to },
  });
}

export function unsupportedReportType(reportType: string) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.REPORT_TYPE_UNSUPPORTED,
    message: `Unsupported report type: ${reportType}`,
    details: { reportType },
  });
}

export function reportGenerationFailed(
  reportId: string,
  cause?: unknown,
) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.REPORT_GENERATION_FAILED,
    message: `Report generation failed for ${reportId}`,
    details: { reportId },
    cause,
  });
}
