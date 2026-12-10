import { COMMAND_CENTRE_ERROR_CODES } from "./error-codes.ts";
import type { CommandCentreErrorCode } from "./error-codes.ts";

export interface ErrorCatalogueEntry {
  status: number;
  message: string;
}

/**
 * Default HTTP status and message for every stable error
 * code. Domain factories may override the message but should
 * keep the status unless there is a documented reason.
 */
export const ERROR_CATALOGUE: Record<
  CommandCentreErrorCode,
  ErrorCatalogueEntry
> = {
  [COMMAND_CENTRE_ERROR_CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [COMMAND_CENTRE_ERROR_CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [COMMAND_CENTRE_ERROR_CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [COMMAND_CENTRE_ERROR_CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [COMMAND_CENTRE_ERROR_CODES.BRIEFING_NOT_FOUND]: {
    status: 404,
    message: "Briefing not found",
  },
  [COMMAND_CENTRE_ERROR_CODES.BRIEFING_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid briefing status transition",
  },

  [COMMAND_CENTRE_ERROR_CODES.CALENDAR_EVENT_NOT_FOUND]: {
    status: 404,
    message: "Calendar event not found",
  },
  [COMMAND_CENTRE_ERROR_CODES.CALENDAR_EVENT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid calendar event status transition",
  },
  [COMMAND_CENTRE_ERROR_CODES.CALENDAR_EVENT_INVALID_WINDOW]: {
    status: 400,
    message: "Invalid event time window",
  },

  [COMMAND_CENTRE_ERROR_CODES.NOTIFICATION_NOT_FOUND]: {
    status: 404,
    message: "Notification not found",
  },
  [COMMAND_CENTRE_ERROR_CODES.NOTIFICATION_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid notification status transition",
  },

  [COMMAND_CENTRE_ERROR_CODES.KPI_NOT_FOUND]: {
    status: 404,
    message: "KPI not found",
  },
  [COMMAND_CENTRE_ERROR_CODES.KPI_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid KPI status transition",
  },
  [COMMAND_CENTRE_ERROR_CODES.KPI_INVALID_VALUE]: {
    status: 400,
    message: "Invalid KPI value",
  },

  [COMMAND_CENTRE_ERROR_CODES.WIDGET_NOT_FOUND]: {
    status: 404,
    message: "Widget not found",
  },
  [COMMAND_CENTRE_ERROR_CODES.WIDGET_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid widget status transition",
  },
  [COMMAND_CENTRE_ERROR_CODES.WIDGET_INVALID_CONFIG]: {
    status: 400,
    message: "Invalid widget configuration",
  },

  [COMMAND_CENTRE_ERROR_CODES.REPORT_NOT_FOUND]: {
    status: 404,
    message: "Report not found",
  },
  [COMMAND_CENTRE_ERROR_CODES.REPORT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid report status transition",
  },
  [COMMAND_CENTRE_ERROR_CODES.REPORT_GENERATION_FAILED]: {
    status: 500,
    message: "Report generation failed",
  },
  [COMMAND_CENTRE_ERROR_CODES.REPORT_TYPE_UNSUPPORTED]: {
    status: 422,
    message: "Unsupported report type",
  },

  [COMMAND_CENTRE_ERROR_CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [COMMAND_CENTRE_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [COMMAND_CENTRE_ERROR_CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Database transaction failed",
  },

  [COMMAND_CENTRE_ERROR_CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [COMMAND_CENTRE_ERROR_CODES.JOB_INVALID_PAYLOAD]: {
    status: 400,
    message: "Invalid job payload",
  },
  [COMMAND_CENTRE_ERROR_CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [COMMAND_CENTRE_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [COMMAND_CENTRE_ERROR_CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(
  code: CommandCentreErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
