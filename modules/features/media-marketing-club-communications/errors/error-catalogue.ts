import { MKTG_ERROR_CODES as CODES } from "./error-codes.ts";
import type { MktgErrorCode } from "./error-codes.ts";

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
  MktgErrorCode,
  ErrorCatalogueEntry
> = {
  [CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [CODES.APPROVALS_NOT_FOUND]: {
    status: 404,
    message: "Approvals not found",
  },
  [CODES.APPROVALS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid approvals status transition",
  },

  [CODES.CALENDAR_ENTRIES_NOT_FOUND]: {
    status: 404,
    message: "CalendarEntries not found",
  },
  [CODES.CALENDAR_ENTRIES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid calendar-entries status transition",
  },

  [CODES.CAMPAIGNS_NOT_FOUND]: {
    status: 404,
    message: "Campaigns not found",
  },
  [CODES.CAMPAIGNS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid campaigns status transition",
  },

  [CODES.CONTENT_ITEMS_NOT_FOUND]: {
    status: 404,
    message: "ContentItems not found",
  },
  [CODES.CONTENT_ITEMS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid content-items status transition",
  },

  [CODES.CRISIS_CASES_NOT_FOUND]: {
    status: 404,
    message: "CrisisCases not found",
  },
  [CODES.CRISIS_CASES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid crisis-cases status transition",
  },

  [CODES.INTERVIEWS_NOT_FOUND]: {
    status: 404,
    message: "Interviews not found",
  },
  [CODES.INTERVIEWS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid interviews status transition",
  },

  [CODES.PERFORMANCE_REPORTS_NOT_FOUND]: {
    status: 404,
    message: "PerformanceReports not found",
  },
  [CODES.PERFORMANCE_REPORTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid performance-reports status transition",
  },

  [CODES.PRODUCTION_REQUESTS_NOT_FOUND]: {
    status: 404,
    message: "ProductionRequests not found",
  },
  [CODES.PRODUCTION_REQUESTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid production-requests status transition",
  },

  [CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Transaction failed",
  },

  [CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [CODES.JOB_INVALID_PAYLOAD]: {
    status: 400,
    message: "Invalid job payload",
  },
  [CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(
  code: MktgErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
