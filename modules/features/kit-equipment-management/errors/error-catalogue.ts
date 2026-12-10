import { KIT_ERROR_CODES as CODES } from "./error-codes.ts";
import type { KitErrorCode } from "./error-codes.ts";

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
  KitErrorCode,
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

  [CODES.ISSUES_NOT_FOUND]: {
    status: 404,
    message: "Issues not found",
  },
  [CODES.ISSUES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid issues status transition",
  },

  [CODES.ITEMS_NOT_FOUND]: {
    status: 404,
    message: "Items not found",
  },
  [CODES.ITEMS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid items status transition",
  },

  [CODES.LAUNDRY_BATCHES_NOT_FOUND]: {
    status: 404,
    message: "LaundryBatches not found",
  },
  [CODES.LAUNDRY_BATCHES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid laundry-batches status transition",
  },

  [CODES.MATCHDAY_KIT_PLANS_NOT_FOUND]: {
    status: 404,
    message: "MatchdayKitPlans not found",
  },
  [CODES.MATCHDAY_KIT_PLANS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid matchday-kit-plans status transition",
  },

  [CODES.ORDERS_NOT_FOUND]: {
    status: 404,
    message: "Orders not found",
  },
  [CODES.ORDERS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid orders status transition",
  },

  [CODES.READINESS_CHECKLISTS_NOT_FOUND]: {
    status: 404,
    message: "ReadinessChecklists not found",
  },
  [CODES.READINESS_CHECKLISTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid readiness-checklists status transition",
  },

  [CODES.REPAIRS_NOT_FOUND]: {
    status: 404,
    message: "Repairs not found",
  },
  [CODES.REPAIRS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid repairs status transition",
  },

  [CODES.STOCK_LEVELS_NOT_FOUND]: {
    status: 404,
    message: "StockLevels not found",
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
  code: KitErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
