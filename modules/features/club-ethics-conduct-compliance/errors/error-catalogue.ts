import { ETHICS_ERROR_CODES as CODES } from "./error-codes.ts";
import type { EthicsErrorCode } from "./error-codes.ts";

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
  EthicsErrorCode,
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

  [CODES.AUDIT_ACTIONS_NOT_FOUND]: {
    status: 404,
    message: "AuditActions not found",
  },
  [CODES.AUDIT_ACTIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid audit-actions status transition",
  },

  [CODES.AUDITS_NOT_FOUND]: {
    status: 404,
    message: "Audits not found",
  },
  [CODES.AUDITS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid audits status transition",
  },

  [CODES.DECLARATIONS_NOT_FOUND]: {
    status: 404,
    message: "Declarations not found",
  },
  [CODES.DECLARATIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid declarations status transition",
  },

  [CODES.GIFTS_HOSPITALITY_NOT_FOUND]: {
    status: 404,
    message: "GiftsHospitality not found",
  },
  [CODES.GIFTS_HOSPITALITY_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid gifts-hospitality status transition",
  },

  [CODES.INTEGRITY_REPORTS_NOT_FOUND]: {
    status: 404,
    message: "IntegrityReports not found",
  },
  [CODES.INTEGRITY_REPORTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid integrity-reports status transition",
  },

  [CODES.INVESTIGATIONS_NOT_FOUND]: {
    status: 404,
    message: "Investigations not found",
  },
  [CODES.INVESTIGATIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid investigations status transition",
  },

  [CODES.POLICIES_NOT_FOUND]: {
    status: 404,
    message: "Policies not found",
  },
  [CODES.POLICIES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid policies status transition",
  },

  [CODES.SAFEGUARDING_CASES_NOT_FOUND]: {
    status: 404,
    message: "SafeguardingCases not found",
  },
  [CODES.SAFEGUARDING_CASES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid safeguarding-cases status transition",
  },

  [CODES.TRAINING_COMPLETIONS_NOT_FOUND]: {
    status: 404,
    message: "TrainingCompletions not found",
  },

  [CODES.TRAINING_COURSES_NOT_FOUND]: {
    status: 404,
    message: "TrainingCourses not found",
  },
  [CODES.TRAINING_COURSES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid training-courses status transition",
  },

  [CODES.WHISTLEBLOWING_REPORTS_NOT_FOUND]: {
    status: 404,
    message: "WhistleblowingReports not found",
  },
  [CODES.WHISTLEBLOWING_REPORTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid whistleblowing-reports status transition",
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
  code: EthicsErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
