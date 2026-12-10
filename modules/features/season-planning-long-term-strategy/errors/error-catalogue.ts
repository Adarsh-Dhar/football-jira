import { SEASON_ERROR_CODES as CODES } from "./error-codes.ts";
import type { SeasonErrorCode } from "./error-codes.ts";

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
  SeasonErrorCode,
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

  [CODES.BUDGET_PLANS_NOT_FOUND]: {
    status: 404,
    message: "BudgetPlans not found",
  },
  [CODES.BUDGET_PLANS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid budget-plans status transition",
  },

  [CODES.CALENDAR_ENTRIES_NOT_FOUND]: {
    status: 404,
    message: "CalendarEntries not found",
  },
  [CODES.CALENDAR_ENTRIES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid calendar-entries status transition",
  },

  [CODES.INITIATIVES_NOT_FOUND]: {
    status: 404,
    message: "Initiatives not found",
  },
  [CODES.INITIATIVES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid initiatives status transition",
  },

  [CODES.OBJECTIVES_NOT_FOUND]: {
    status: 404,
    message: "Objectives not found",
  },
  [CODES.OBJECTIVES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid objectives status transition",
  },

  [CODES.REVIEWS_NOT_FOUND]: {
    status: 404,
    message: "Reviews not found",
  },
  [CODES.REVIEWS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid reviews status transition",
  },

  [CODES.SEASONS_NOT_FOUND]: {
    status: 404,
    message: "Seasons not found",
  },
  [CODES.SEASONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid seasons status transition",
  },

  [CODES.SQUAD_PLANS_NOT_FOUND]: {
    status: 404,
    message: "SquadPlans not found",
  },
  [CODES.SQUAD_PLANS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid squad-plans status transition",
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
  code: SeasonErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
