import { NUTR_ERROR_CODES as CODES } from "./error-codes.ts";
import type { NutrErrorCode } from "./error-codes.ts";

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
  NutrErrorCode,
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

  [CODES.CATERING_ORDERS_NOT_FOUND]: {
    status: 404,
    message: "CateringOrders not found",
  },
  [CODES.CATERING_ORDERS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid catering-orders status transition",
  },

  [CODES.DIETARY_REQUIREMENTS_NOT_FOUND]: {
    status: 404,
    message: "DietaryRequirements not found",
  },

  [CODES.FEEDBACK_NOT_FOUND]: {
    status: 404,
    message: "Feedback not found",
  },

  [CODES.MATCHDAY_CATERING_NOT_FOUND]: {
    status: 404,
    message: "MatchdayCatering not found",
  },
  [CODES.MATCHDAY_CATERING_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid matchday-catering status transition",
  },

  [CODES.MEAL_PLANS_NOT_FOUND]: {
    status: 404,
    message: "MealPlans not found",
  },
  [CODES.MEAL_PLANS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid meal-plans status transition",
  },

  [CODES.MENUS_NOT_FOUND]: {
    status: 404,
    message: "Menus not found",
  },
  [CODES.MENUS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid menus status transition",
  },

  [CODES.STOCK_ITEMS_NOT_FOUND]: {
    status: 404,
    message: "StockItems not found",
  },

  [CODES.SUPPLEMENT_APPROVALS_NOT_FOUND]: {
    status: 404,
    message: "SupplementApprovals not found",
  },
  [CODES.SUPPLEMENT_APPROVALS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid supplement-approvals status transition",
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
  code: NutrErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
