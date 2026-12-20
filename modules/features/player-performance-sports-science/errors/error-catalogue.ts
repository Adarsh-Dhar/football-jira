import { PERF_ERROR_CODES } from "./error-codes.ts";
import type { PerfErrorCode } from "./error-codes.ts";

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
  PerfErrorCode,
  ErrorCatalogueEntry
> = {
  [PERF_ERROR_CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [PERF_ERROR_CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [PERF_ERROR_CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [PERF_ERROR_CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [PERF_ERROR_CODES.GPS_IMPORT_NOT_FOUND]: {
    status: 404,
    message: "GPS import not found",
  },
  [PERF_ERROR_CODES.GPS_IMPORT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid GPS import status transition",
  },
  [PERF_ERROR_CODES.CSV_COLUMN_PROFILE_NOT_FOUND]: {
    status: 404,
    message: "CSV column mapping profile not found",
  },

  [PERF_ERROR_CODES.TRAINING_LOAD_NOT_FOUND]: {
    status: 404,
    message: "Training load record not found",
  },

  [PERF_ERROR_CODES.WORKLOAD_ALERT_NOT_FOUND]: {
    status: 404,
    message: "Workload alert not found",
  },
  [PERF_ERROR_CODES.WORKLOAD_ALERT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid workload alert status transition",
  },

  [PERF_ERROR_CODES.FITNESS_TEST_NOT_FOUND]: {
    status: 404,
    message: "Fitness test not found",
  },
  [PERF_ERROR_CODES.FITNESS_TEST_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid fitness test status transition",
  },

  [PERF_ERROR_CODES.FITNESS_RESULT_NOT_FOUND]: {
    status: 404,
    message: "Fitness result not found",
  },
  [PERF_ERROR_CODES.FITNESS_RESULT_TEST_NOT_FOUND]: {
    status: 404,
    message: "Referenced fitness test not found",
  },

  [PERF_ERROR_CODES.PROGRAMME_NOT_FOUND]: {
    status: 404,
    message: "Programme not found",
  },
  [PERF_ERROR_CODES.PROGRAMME_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid programme status transition",
  },

  [PERF_ERROR_CODES.OBJECTIVE_NOT_FOUND]: {
    status: 404,
    message: "Performance objective not found",
  },
  [PERF_ERROR_CODES.OBJECTIVE_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid objective status transition",
  },

  [PERF_ERROR_CODES.REVIEW_MEETING_NOT_FOUND]: {
    status: 404,
    message: "Review meeting not found",
  },
  [PERF_ERROR_CODES.REVIEW_MEETING_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid review meeting status transition",
  },

  [PERF_ERROR_CODES.RECOVERY_ACTIVITY_NOT_FOUND]: {
    status: 404,
    message: "Recovery activity not found",
  },
  [PERF_ERROR_CODES.RECOVERY_ACTIVITY_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid recovery activity status transition",
  },

  [PERF_ERROR_CODES.MATCH_SUMMARY_NOT_FOUND]: {
    status: 404,
    message: "Match performance summary not found",
  },

  [PERF_ERROR_CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [PERF_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [PERF_ERROR_CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Transaction failed",
  },

  [PERF_ERROR_CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [PERF_ERROR_CODES.JOB_INVALID_PAYLOAD]: {
    status: 500,
    message: "Invalid job payload",
  },
  [PERF_ERROR_CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [PERF_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [PERF_ERROR_CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(code: PerfErrorCode) {
  return ERROR_CATALOGUE[code];
}
