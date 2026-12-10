import { COACH_ERROR_CODES } from "./error-codes.ts";
import type { CoachErrorCode } from "./error-codes.ts";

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
  CoachErrorCode,
  ErrorCatalogueEntry
> = {
  [COACH_ERROR_CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [COACH_ERROR_CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [COACH_ERROR_CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [COACH_ERROR_CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [COACH_ERROR_CODES.SESSION_NOT_FOUND]: {
    status: 404,
    message: "Training session not found",
  },
  [COACH_ERROR_CODES.SESSION_INVALID_STATUS]: {
    status: 422,
    message: "Invalid session status transition",
  },

  [COACH_ERROR_CODES.SESSION_PLAN_NOT_FOUND]: {
    status: 404,
    message: "Session plan not found",
  },
  [COACH_ERROR_CODES.SESSION_PLAN_INVALID_STATUS]: {
    status: 422,
    message: "Invalid session plan status transition",
  },
  [COACH_ERROR_CODES.SESSION_PLAN_SESSION_NOT_FOUND]: {
    status: 404,
    message: "Session for plan not found",
  },

  [COACH_ERROR_CODES.DRILL_NOT_FOUND]: {
    status: 404,
    message: "Drill not found",
  },
  [COACH_ERROR_CODES.DRILL_INVALID_STATUS]: {
    status: 422,
    message: "Invalid drill status transition",
  },

  [COACH_ERROR_CODES.ATTENDANCE_NOT_FOUND]: {
    status: 404,
    message: "Attendance record not found",
  },
  [COACH_ERROR_CODES.ATTENDANCE_SESSION_NOT_FOUND]: {
    status: 404,
    message: "Session for attendance record not found",
  },
  [COACH_ERROR_CODES.ATTENDANCE_DUPLICATE]: {
    status: 409,
    message: "Attendance already recorded for this player and session",
  },
  [COACH_ERROR_CODES.ATTENDANCE_SESSION_CANCELLED]: {
    status: 422,
    message: "Cannot record attendance for a cancelled session",
  },

  [COACH_ERROR_CODES.TRAINING_GROUP_NOT_FOUND]: {
    status: 404,
    message: "Training group not found",
  },
  [COACH_ERROR_CODES.TRAINING_GROUP_INVALID_STATUS]: {
    status: 422,
    message: "Invalid training group status transition",
  },

  [COACH_ERROR_CODES.COACH_ASSIGNMENT_NOT_FOUND]: {
    status: 404,
    message: "Coach assignment not found",
  },
  [COACH_ERROR_CODES.COACH_ASSIGNMENT_INVALID_STATUS]: {
    status: 422,
    message: "Invalid coach assignment status transition",
  },
  [COACH_ERROR_CODES.COACH_ASSIGNMENT_SESSION_NOT_FOUND]: {
    status: 404,
    message: "Session for coach assignment not found",
  },

  [COACH_ERROR_CODES.DEVELOPMENT_OBJECTIVE_NOT_FOUND]: {
    status: 404,
    message: "Development objective not found",
  },
  [COACH_ERROR_CODES.DEVELOPMENT_OBJECTIVE_INVALID_STATUS]: {
    status: 422,
    message: "Invalid development objective status transition",
  },
  [COACH_ERROR_CODES.DEVELOPMENT_OBJECTIVE_INVALID_DATE]: {
    status: 422,
    message: "Review date must be a valid ISO date",
  },

  [COACH_ERROR_CODES.TRAINING_PROGRAMME_NOT_FOUND]: {
    status: 404,
    message: "Training programme not found",
  },
  [COACH_ERROR_CODES.TRAINING_PROGRAMME_INVALID_STATUS]: {
    status: 422,
    message: "Invalid training programme status transition",
  },
  [COACH_ERROR_CODES.TRAINING_PROGRAMME_INVALID_DATES]: {
    status: 422,
    message: "Programme end date must be on or after its start date",
  },

  [COACH_ERROR_CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [COACH_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [COACH_ERROR_CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Transaction failed",
  },

  [COACH_ERROR_CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [COACH_ERROR_CODES.JOB_INVALID_PAYLOAD]: {
    status: 500,
    message: "Invalid job payload",
  },
  [COACH_ERROR_CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [COACH_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [COACH_ERROR_CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(code: CoachErrorCode) {
  return ERROR_CATALOGUE[code];
}
