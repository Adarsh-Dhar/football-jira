import { CEVENT_ERROR_CODES as CODES } from "./error-codes.ts";
import type { CeventErrorCode } from "./error-codes.ts";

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
  CeventErrorCode,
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

  [CODES.APPEARANCES_NOT_FOUND]: {
    status: 404,
    message: "Appearances not found",
  },
  [CODES.APPEARANCES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid appearances status transition",
  },

  [CODES.EVENT_REPORTS_NOT_FOUND]: {
    status: 404,
    message: "EventReports not found",
  },
  [CODES.EVENT_REPORTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid event-reports status transition",
  },

  [CODES.EVENTS_NOT_FOUND]: {
    status: 404,
    message: "Events not found",
  },
  [CODES.EVENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid events status transition",
  },

  [CODES.EXPENDITURE_NOT_FOUND]: {
    status: 404,
    message: "Expenditure not found",
  },

  [CODES.GUESTS_NOT_FOUND]: {
    status: 404,
    message: "Guests not found",
  },
  [CODES.GUESTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid guests status transition",
  },

  [CODES.HOSPITALITY_PACKAGES_NOT_FOUND]: {
    status: 404,
    message: "HospitalityPackages not found",
  },
  [CODES.HOSPITALITY_PACKAGES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid hospitality-packages status transition",
  },

  [CODES.PARTNERS_NOT_FOUND]: {
    status: 404,
    message: "Partners not found",
  },
  [CODES.PARTNERS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid partners status transition",
  },

  [CODES.REGISTRATIONS_NOT_FOUND]: {
    status: 404,
    message: "Registrations not found",
  },
  [CODES.REGISTRATIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid registrations status transition",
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
  code: CeventErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
