import { INJURY_ERROR_CODES } from "./error-codes.ts";
import type { InjuryErrorCode } from "./error-codes.ts";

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
  InjuryErrorCode,
  ErrorCatalogueEntry
> = {
  [INJURY_ERROR_CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [INJURY_ERROR_CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [INJURY_ERROR_CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [INJURY_ERROR_CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [INJURY_ERROR_CODES.INJURY_NOT_FOUND]: {
    status: 404,
    message: "Injury record not found",
  },
  [INJURY_ERROR_CODES.INJURY_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid injury status transition",
  },

  [INJURY_ERROR_CODES.ASSESSMENT_NOT_FOUND]: {
    status: 404,
    message: "Assessment not found",
  },
  [INJURY_ERROR_CODES.ASSESSMENT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid assessment status transition",
  },
  [INJURY_ERROR_CODES.ASSESSMENT_INJURY_NOT_FOUND]: {
    status: 404,
    message: "Injury record not found for assessment",
  },

  [INJURY_ERROR_CODES.TREATMENT_PLAN_NOT_FOUND]: {
    status: 404,
    message: "Treatment plan not found",
  },
  [INJURY_ERROR_CODES.TREATMENT_PLAN_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid treatment plan status transition",
  },
  [INJURY_ERROR_CODES.TREATMENT_PLAN_INJURY_NOT_FOUND]: {
    status: 404,
    message: "Injury record not found for treatment plan",
  },

  [INJURY_ERROR_CODES.REHAB_PLAN_NOT_FOUND]: {
    status: 404,
    message: "Rehabilitation plan not found",
  },
  [INJURY_ERROR_CODES.REHAB_PLAN_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid rehabilitation plan status transition",
  },
  [INJURY_ERROR_CODES.REHAB_PLAN_INJURY_NOT_FOUND]: {
    status: 404,
    message: "Injury record not found for rehabilitation plan",
  },

  [INJURY_ERROR_CODES.REHAB_SESSION_NOT_FOUND]: {
    status: 404,
    message: "Rehabilitation session not found",
  },
  [INJURY_ERROR_CODES.REHAB_SESSION_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid rehabilitation session status transition",
  },
  [INJURY_ERROR_CODES.REHAB_SESSION_PLAN_NOT_FOUND]: {
    status: 404,
    message: "Rehabilitation plan not found for session",
  },

  [INJURY_ERROR_CODES.MILESTONE_NOT_FOUND]: {
    status: 404,
    message: "Milestone not found",
  },
  [INJURY_ERROR_CODES.MILESTONE_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid milestone status transition",
  },
  [INJURY_ERROR_CODES.MILESTONE_INJURY_NOT_FOUND]: {
    status: 404,
    message: "Injury record not found for milestone",
  },

  [INJURY_ERROR_CODES.TRAINING_RESTRICTION_NOT_FOUND]: {
    status: 404,
    message: "Training restriction not found",
  },
  [INJURY_ERROR_CODES.TRAINING_RESTRICTION_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid training restriction status transition",
  },

  [INJURY_ERROR_CODES.AVAILABILITY_NOT_FOUND]: {
    status: 404,
    message: "Availability record not found",
  },
  [INJURY_ERROR_CODES.AVAILABILITY_INVALID_STATUS]: {
    status: 422,
    message: "Invalid availability status",
  },
  [INJURY_ERROR_CODES.AVAILABILITY_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid availability record transition",
  },

  [INJURY_ERROR_CODES.RETURN_TO_TRAINING_NOT_FOUND]: {
    status: 404,
    message: "Return-to-training stage not found",
  },
  [INJURY_ERROR_CODES.RETURN_TO_TRAINING_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid return-to-training status transition",
  },
  [INJURY_ERROR_CODES.RETURN_TO_TRAINING_INJURY_NOT_FOUND]: {
    status: 404,
    message: "Injury record not found for return-to-training stage",
  },

  [INJURY_ERROR_CODES.CLEARANCE_NOT_FOUND]: {
    status: 404,
    message: "Clearance request not found",
  },
  [INJURY_ERROR_CODES.CLEARANCE_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid clearance status transition",
  },
  [INJURY_ERROR_CODES.CLEARANCE_INJURY_NOT_FOUND]: {
    status: 404,
    message: "Injury record not found for clearance",
  },
  [INJURY_ERROR_CODES.CLEARANCE_APPROVAL_REQUIRED]: {
    status: 403,
    message: "Clearance decisions require the approval permission",
  },
  [INJURY_ERROR_CODES.CLEARANCE_DUPLICATE]: {
    status: 409,
    message: "A clearance request already exists for this injury",
  },

  [INJURY_ERROR_CODES.STAFF_ASSIGNMENT_NOT_FOUND]: {
    status: 404,
    message: "Staff assignment not found",
  },
  [INJURY_ERROR_CODES.STAFF_ASSIGNMENT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid staff assignment status transition",
  },
  [INJURY_ERROR_CODES.STAFF_ASSIGNMENT_INJURY_NOT_FOUND]: {
    status: 404,
    message: "Injury record not found for staff assignment",
  },

  [INJURY_ERROR_CODES.REPORT_NOT_FOUND]: {
    status: 404,
    message: "Injury report not found",
  },
  [INJURY_ERROR_CODES.REPORT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid report status transition",
  },
  [INJURY_ERROR_CODES.REPORT_PERIOD_INVALID]: {
    status: 422,
    message: "Report period end must be on or after its start",
  },

  [INJURY_ERROR_CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [INJURY_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [INJURY_ERROR_CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Transaction failed",
  },

  [INJURY_ERROR_CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [INJURY_ERROR_CODES.JOB_INVALID_PAYLOAD]: {
    status: 500,
    message: "Invalid job payload",
  },
  [INJURY_ERROR_CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [INJURY_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [INJURY_ERROR_CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(code: InjuryErrorCode) {
  return ERROR_CATALOGUE[code];
}
