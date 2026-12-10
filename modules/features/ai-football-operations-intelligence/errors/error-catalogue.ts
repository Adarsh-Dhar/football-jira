import { AIOPS_ERROR_CODES as CODES } from "./error-codes.ts";
import type { AiopsErrorCode } from "./error-codes.ts";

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
  AiopsErrorCode,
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

  [CODES.AGENTS_NOT_FOUND]: {
    status: 404,
    message: "Agents not found",
  },
  [CODES.AGENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid agents status transition",
  },

  [CODES.BRIEFINGS_NOT_FOUND]: {
    status: 404,
    message: "Briefings not found",
  },
  [CODES.BRIEFINGS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid briefings status transition",
  },

  [CODES.QUERIES_NOT_FOUND]: {
    status: 404,
    message: "Queries not found",
  },
  [CODES.QUERIES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid queries status transition",
  },

  [CODES.SUGGESTIONS_NOT_FOUND]: {
    status: 404,
    message: "Suggestions not found",
  },
  [CODES.SUGGESTIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid suggestions status transition",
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
  code: AiopsErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
