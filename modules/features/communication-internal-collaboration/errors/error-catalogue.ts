import { COMMS_ERROR_CODES as CODES } from "./error-codes.ts";
import type { CommsErrorCode } from "./error-codes.ts";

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
  CommsErrorCode,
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

  [CODES.ACKNOWLEDGEMENTS_NOT_FOUND]: {
    status: 404,
    message: "Acknowledgements not found",
  },
  [CODES.ACKNOWLEDGEMENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid acknowledgements status transition",
  },

  [CODES.ACTION_ITEMS_NOT_FOUND]: {
    status: 404,
    message: "ActionItems not found",
  },
  [CODES.ACTION_ITEMS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid action-items status transition",
  },

  [CODES.ANNOUNCEMENTS_NOT_FOUND]: {
    status: 404,
    message: "Announcements not found",
  },
  [CODES.ANNOUNCEMENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid announcements status transition",
  },

  [CODES.ESCALATIONS_NOT_FOUND]: {
    status: 404,
    message: "Escalations not found",
  },
  [CODES.ESCALATIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid escalations status transition",
  },

  [CODES.MEETINGS_NOT_FOUND]: {
    status: 404,
    message: "Meetings not found",
  },
  [CODES.MEETINGS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid meetings status transition",
  },

  [CODES.MESSAGE_THREADS_NOT_FOUND]: {
    status: 404,
    message: "MessageThreads not found",
  },
  [CODES.MESSAGE_THREADS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid message-threads status transition",
  },

  [CODES.SHARED_DOCUMENTS_NOT_FOUND]: {
    status: 404,
    message: "SharedDocuments not found",
  },
  [CODES.SHARED_DOCUMENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid shared-documents status transition",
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
  code: CommsErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
