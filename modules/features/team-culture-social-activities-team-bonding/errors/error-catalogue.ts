import { CULTURE_ERROR_CODES as CODES } from "./error-codes.ts";
import type { CultureErrorCode } from "./error-codes.ts";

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
  CultureErrorCode,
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

  [CODES.BIRTHDAYS_NOT_FOUND]: {
    status: 404,
    message: "Birthdays not found",
  },

  [CODES.CELEBRATIONS_NOT_FOUND]: {
    status: 404,
    message: "Celebrations not found",
  },
  [CODES.CELEBRATIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid celebrations status transition",
  },

  [CODES.DIETARY_REQUIREMENTS_NOT_FOUND]: {
    status: 404,
    message: "DietaryRequirements not found",
  },

  [CODES.DINNER_PLANS_NOT_FOUND]: {
    status: 404,
    message: "DinnerPlans not found",
  },
  [CODES.DINNER_PLANS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid dinner-plans status transition",
  },

  [CODES.EVENTS_NOT_FOUND]: {
    status: 404,
    message: "Events not found",
  },
  [CODES.EVENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid events status transition",
  },

  [CODES.EXPENSES_NOT_FOUND]: {
    status: 404,
    message: "Expenses not found",
  },

  [CODES.FEEDBACK_NOT_FOUND]: {
    status: 404,
    message: "Feedback not found",
  },

  [CODES.RECOGNITIONS_NOT_FOUND]: {
    status: 404,
    message: "Recognitions not found",
  },

  [CODES.RSVPS_NOT_FOUND]: {
    status: 404,
    message: "Rsvps not found",
  },
  [CODES.RSVPS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid rsvps status transition",
  },

  [CODES.SOCIAL_BUDGETS_NOT_FOUND]: {
    status: 404,
    message: "SocialBudgets not found",
  },

  [CODES.TRADITIONS_NOT_FOUND]: {
    status: 404,
    message: "Traditions not found",
  },

  [CODES.TRANSPORT_NOT_FOUND]: {
    status: 404,
    message: "Transport not found",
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
  code: CultureErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
