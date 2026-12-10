import { SEC_ERROR_CODES as CODES } from "./error-codes.ts";
import type { SecErrorCode } from "./error-codes.ts";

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
  SecErrorCode,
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

  [CODES.ACCESS_PASSES_NOT_FOUND]: {
    status: 404,
    message: "AccessPasses not found",
  },
  [CODES.ACCESS_PASSES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid access-passes status transition",
  },

  [CODES.INCIDENTS_NOT_FOUND]: {
    status: 404,
    message: "Incidents not found",
  },
  [CODES.INCIDENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid incidents status transition",
  },

  [CODES.INSPECTIONS_NOT_FOUND]: {
    status: 404,
    message: "Inspections not found",
  },
  [CODES.INSPECTIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid inspections status transition",
  },

  [CODES.PROCEDURES_NOT_FOUND]: {
    status: 404,
    message: "Procedures not found",
  },
  [CODES.PROCEDURES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid procedures status transition",
  },

  [CODES.RISKS_NOT_FOUND]: {
    status: 404,
    message: "Risks not found",
  },
  [CODES.RISKS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid risks status transition",
  },

  [CODES.SECURITY_PLANS_NOT_FOUND]: {
    status: 404,
    message: "SecurityPlans not found",
  },
  [CODES.SECURITY_PLANS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid security-plans status transition",
  },

  [CODES.VISITORS_NOT_FOUND]: {
    status: 404,
    message: "Visitors not found",
  },
  [CODES.VISITORS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid visitors status transition",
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
  code: SecErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
