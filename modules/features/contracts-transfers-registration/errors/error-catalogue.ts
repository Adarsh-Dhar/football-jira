import { CTR_ERROR_CODES } from "./error-codes.ts";
import type { CtrErrorCode } from "./error-codes.ts";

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
  CtrErrorCode,
  ErrorCatalogueEntry
> = {
  [CTR_ERROR_CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [CTR_ERROR_CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [CTR_ERROR_CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [CTR_ERROR_CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [CTR_ERROR_CODES.CONTRACT_NOT_FOUND]: {
    status: 404,
    message: "Contract not found",
  },
  [CTR_ERROR_CODES.CONTRACT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid contract status transition",
  },

  [CTR_ERROR_CODES.RENEWAL_NOT_FOUND]: {
    status: 404,
    message: "Renewal not found",
  },
  [CTR_ERROR_CODES.RENEWAL_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid renewal status transition",
  },

  [CTR_ERROR_CODES.LOAN_NOT_FOUND]: {
    status: 404,
    message: "Loan not found",
  },
  [CTR_ERROR_CODES.LOAN_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid loan status transition",
  },

  [CTR_ERROR_CODES.TRANSFER_NOT_FOUND]: {
    status: 404,
    message: "Transfer not found",
  },
  [CTR_ERROR_CODES.TRANSFER_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid transfer status transition",
  },

  [CTR_ERROR_CODES.REGISTRATION_NOT_FOUND]: {
    status: 404,
    message: "Registration not found",
  },
  [CTR_ERROR_CODES.REGISTRATION_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid registration status transition",
  },

  [CTR_ERROR_CODES.TRANSFER_WINDOW_NOT_FOUND]: {
    status: 404,
    message: "Transfer window not found",
  },
  [CTR_ERROR_CODES.TRANSFER_WINDOW_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid transfer window status transition",
  },
  [CTR_ERROR_CODES.TRANSFER_WINDOW_INVALID_DATES]: {
    status: 422,
    message: "Transfer window closes before it opens",
  },

  [CTR_ERROR_CODES.AGENT_NOT_FOUND]: {
    status: 404,
    message: "Agent not found",
  },

  [CTR_ERROR_CODES.OBLIGATION_NOT_FOUND]: {
    status: 404,
    message: "Obligation not found",
  },
  [CTR_ERROR_CODES.OBLIGATION_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid obligation status transition",
  },

  [CTR_ERROR_CODES.WORK_PERMIT_NOT_FOUND]: {
    status: 404,
    message: "Work permit not found",
  },
  [CTR_ERROR_CODES.WORK_PERMIT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid work permit status transition",
  },

  [CTR_ERROR_CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [CTR_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [CTR_ERROR_CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Transaction failed",
  },

  [CTR_ERROR_CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [CTR_ERROR_CODES.JOB_INVALID_PAYLOAD]: {
    status: 500,
    message: "Invalid job payload",
  },
  [CTR_ERROR_CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [CTR_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [CTR_ERROR_CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(code: CtrErrorCode) {
  return ERROR_CATALOGUE[code];
}
