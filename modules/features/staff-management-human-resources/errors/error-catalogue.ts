import { HR_ERROR_CODES as CODES } from "./error-codes.ts";
import type { HrErrorCode } from "./error-codes.ts";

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
  HrErrorCode,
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

  [CODES.CONTRACTS_NOT_FOUND]: {
    status: 404,
    message: "Contracts not found",
  },
  [CODES.CONTRACTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid contracts status transition",
  },

  [CODES.DEPARTMENT_TRANSFERS_NOT_FOUND]: {
    status: 404,
    message: "DepartmentTransfers not found",
  },
  [CODES.DEPARTMENT_TRANSFERS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid department-transfers status transition",
  },

  [CODES.DISCIPLINARY_CASES_NOT_FOUND]: {
    status: 404,
    message: "DisciplinaryCases not found",
  },
  [CODES.DISCIPLINARY_CASES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid disciplinary-cases status transition",
  },

  [CODES.DOCUMENTS_NOT_FOUND]: {
    status: 404,
    message: "Documents not found",
  },

  [CODES.FEEDBACK_NOT_FOUND]: {
    status: 404,
    message: "Feedback not found",
  },

  [CODES.GRIEVANCES_NOT_FOUND]: {
    status: 404,
    message: "Grievances not found",
  },
  [CODES.GRIEVANCES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid grievances status transition",
  },

  [CODES.LEAVE_REQUESTS_NOT_FOUND]: {
    status: 404,
    message: "LeaveRequests not found",
  },
  [CODES.LEAVE_REQUESTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid leave-requests status transition",
  },

  [CODES.OFFBOARDING_TASKS_NOT_FOUND]: {
    status: 404,
    message: "OffboardingTasks not found",
  },
  [CODES.OFFBOARDING_TASKS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid offboarding-tasks status transition",
  },

  [CODES.ONBOARDING_TASKS_NOT_FOUND]: {
    status: 404,
    message: "OnboardingTasks not found",
  },
  [CODES.ONBOARDING_TASKS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid onboarding-tasks status transition",
  },

  [CODES.PERFORMANCE_REVIEWS_NOT_FOUND]: {
    status: 404,
    message: "PerformanceReviews not found",
  },
  [CODES.PERFORMANCE_REVIEWS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid performance-reviews status transition",
  },

  [CODES.SHIFTS_NOT_FOUND]: {
    status: 404,
    message: "Shifts not found",
  },

  [CODES.STAFF_NOT_FOUND]: {
    status: 404,
    message: "Staff not found",
  },
  [CODES.STAFF_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid staff status transition",
  },

  [CODES.TRAINING_RECORDS_NOT_FOUND]: {
    status: 404,
    message: "TrainingRecords not found",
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
  code: HrErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
