import { DISC_ERROR_CODES as CODES } from "./error-codes.ts";
import type { DiscErrorCode } from "./error-codes.ts";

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
  DiscErrorCode,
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

  [CODES.APPEALS_NOT_FOUND]: {
    status: 404,
    message: "Appeals not found",
  },
  [CODES.APPEALS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid appeals status transition",
  },

  [CODES.CATEGORIES_NOT_FOUND]: {
    status: 404,
    message: "Categories not found",
  },
  [CODES.CATEGORIES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid categories status transition",
  },

  [CODES.EXEMPTIONS_NOT_FOUND]: {
    status: 404,
    message: "Exemptions not found",
  },
  [CODES.EXEMPTIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid exemptions status transition",
  },

  [CODES.FINE_FUND_ENTRIES_NOT_FOUND]: {
    status: 404,
    message: "FineFundEntries not found",
  },

  [CODES.INCIDENTS_NOT_FOUND]: {
    status: 404,
    message: "Incidents not found",
  },
  [CODES.INCIDENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid incidents status transition",
  },

  [CODES.POLICIES_NOT_FOUND]: {
    status: 404,
    message: "Policies not found",
  },
  [CODES.POLICIES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid policies status transition",
  },

  [CODES.REPORTS_NOT_FOUND]: {
    status: 404,
    message: "Reports not found",
  },
  [CODES.REPORTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid reports status transition",
  },

  [CODES.SANCTION_NOTIFICATIONS_NOT_FOUND]: {
    status: 404,
    message: "SanctionNotifications not found",
  },

  [CODES.SANCTIONS_NOT_FOUND]: {
    status: 404,
    message: "Sanctions not found",
  },
  [CODES.SANCTIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid sanctions status transition",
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
  code: DiscErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
