import {
  DEPENDENCY_ENGINE_ERROR_CODES,
} from "./error-codes.ts";
import type { DependencyEngineErrorCode } from "./error-codes.ts";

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
  DependencyEngineErrorCode,
  ErrorCatalogueEntry
> = {
  [DEPENDENCY_ENGINE_ERROR_CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [DEPENDENCY_ENGINE_ERROR_CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [DEPENDENCY_ENGINE_ERROR_CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [DEPENDENCY_ENGINE_ERROR_CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [DEPENDENCY_ENGINE_ERROR_CODES.EVENT_TYPE_NOT_FOUND]: {
    status: 404,
    message: "Event type not found",
  },
  [DEPENDENCY_ENGINE_ERROR_CODES.EVENT_TYPE_IN_USE]: {
    status: 409,
    message: "Event type is still referenced by active dependency rules",
  },
  [DEPENDENCY_ENGINE_ERROR_CODES.EVENT_TYPE_INVALID_STATUS]: {
    status: 422,
    message: "Invalid event type status transition",
  },

  [DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_RULE_NOT_FOUND]: {
    status: 404,
    message: "Dependency rule not found",
  },
  [DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_RULE_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid dependency rule status transition",
  },
  [DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_RULE_UNKNOWN_EVENT_TYPE]: {
    status: 400,
    message: "Referenced event type does not exist",
  },

  [DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_NOT_FOUND]: {
    status: 404,
    message: "Dependency not found",
  },
  [DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid dependency status transition",
  },
  [DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_SELF_REFERENCE]: {
    status: 400,
    message: "A dependency cannot reference itself",
  },

  [DEPENDENCY_ENGINE_ERROR_CODES.OCCURRENCE_NOT_FOUND]: {
    status: 404,
    message: "Occurrence not found",
  },
  [DEPENDENCY_ENGINE_ERROR_CODES.OCCURRENCE_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid occurrence status transition",
  },
  [DEPENDENCY_ENGINE_ERROR_CODES.OCCURRENCE_UNKNOWN_EVENT_TYPE]: {
    status: 400,
    message: "Referenced event type does not exist",
  },

  [DEPENDENCY_ENGINE_ERROR_CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [DEPENDENCY_ENGINE_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [DEPENDENCY_ENGINE_ERROR_CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Transaction failed",
  },

  [DEPENDENCY_ENGINE_ERROR_CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [DEPENDENCY_ENGINE_ERROR_CODES.JOB_INVALID_PAYLOAD]: {
    status: 400,
    message: "Invalid job payload",
  },
  [DEPENDENCY_ENGINE_ERROR_CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [DEPENDENCY_ENGINE_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [DEPENDENCY_ENGINE_ERROR_CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(
  code: DependencyEngineErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
