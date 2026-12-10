import { DEPT_ERROR_CODES } from "./error-codes.ts";
import type { DeptErrorCode } from "./error-codes.ts";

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
  DeptErrorCode,
  ErrorCatalogueEntry
> = {
  [DEPT_ERROR_CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [DEPT_ERROR_CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [DEPT_ERROR_CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [DEPT_ERROR_CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [DEPT_ERROR_CODES.DEPARTMENT_NOT_FOUND]: {
    status: 404,
    message: "Department not found",
  },
  [DEPT_ERROR_CODES.DEPARTMENT_INVALID_STATUS]: {
    status: 422,
    message: "Invalid department status transition",
  },
  [DEPT_ERROR_CODES.DEPARTMENT_ARCHIVED]: {
    status: 409,
    message: "Department is archived",
  },
  [DEPT_ERROR_CODES.DEPARTMENT_HAS_ACTIVE_CHILDREN]: {
    status: 409,
    message: "Department has active child departments",
  },

  [DEPT_ERROR_CODES.MEMBER_NOT_FOUND]: {
    status: 404,
    message: "Department member not found",
  },
  [DEPT_ERROR_CODES.MEMBER_ALREADY_EXISTS]: {
    status: 409,
    message: "Person is already an active member of this department",
  },
  [DEPT_ERROR_CODES.MEMBER_INVALID_STATUS]: {
    status: 422,
    message: "Invalid department member status transition",
  },
  [DEPT_ERROR_CODES.MEMBER_DEPARTMENT_ARCHIVED]: {
    status: 409,
    message: "Cannot add members to an archived department",
  },

  [DEPT_ERROR_CODES.RESPONSIBILITY_NOT_FOUND]: {
    status: 404,
    message: "Department responsibility not found",
  },
  [DEPT_ERROR_CODES.RESPONSIBILITY_DEPARTMENT_ARCHIVED]: {
    status: 409,
    message: "Cannot change responsibilities of an archived department",
  },

  [DEPT_ERROR_CODES.OBJECTIVE_NOT_FOUND]: {
    status: 404,
    message: "Department objective not found",
  },
  [DEPT_ERROR_CODES.OBJECTIVE_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid department objective status transition",
  },
  [DEPT_ERROR_CODES.OBJECTIVE_DEPARTMENT_ARCHIVED]: {
    status: 409,
    message: "Cannot change objectives of an archived department",
  },

  [DEPT_ERROR_CODES.CROSS_DEPARTMENT_REQUEST_NOT_FOUND]: {
    status: 404,
    message: "Cross-department request not found",
  },
  [DEPT_ERROR_CODES.CROSS_DEPARTMENT_REQUEST_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid cross-department request status transition",
  },
  [DEPT_ERROR_CODES.CROSS_DEPARTMENT_REQUEST_SAME_DEPARTMENT]: {
    status: 400,
    message: "Source and target departments must differ",
  },
  [DEPT_ERROR_CODES.CROSS_DEPARTMENT_REQUEST_DEPARTMENT_UNAVAILABLE]: {
    status: 409,
    message: "One or both departments are unavailable",
  },

  [DEPT_ERROR_CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [DEPT_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [DEPT_ERROR_CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Database transaction failed",
  },

  [DEPT_ERROR_CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [DEPT_ERROR_CODES.JOB_INVALID_PAYLOAD]: {
    status: 400,
    message: "Invalid job payload",
  },
  [DEPT_ERROR_CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [DEPT_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [DEPT_ERROR_CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(
  code: DeptErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
