import { RECRUIT_ERROR_CODES as CODES } from "./error-codes.ts";
import type { RecruitErrorCode } from "./error-codes.ts";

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
  RecruitErrorCode,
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

  [CODES.APPROVALS_NOT_FOUND]: {
    status: 404,
    message: "Approvals not found",
  },
  [CODES.APPROVALS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid approvals status transition",
  },

  [CODES.DUE_DILIGENCE_NOT_FOUND]: {
    status: 404,
    message: "DueDiligence not found",
  },
  [CODES.DUE_DILIGENCE_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid due-diligence status transition",
  },

  [CODES.MEDICAL_REQUESTS_NOT_FOUND]: {
    status: 404,
    message: "MedicalRequests not found",
  },
  [CODES.MEDICAL_REQUESTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid medical-requests status transition",
  },

  [CODES.MEETINGS_NOT_FOUND]: {
    status: 404,
    message: "Meetings not found",
  },
  [CODES.MEETINGS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid meetings status transition",
  },

  [CODES.REPORTS_NOT_FOUND]: {
    status: 404,
    message: "Reports not found",
  },
  [CODES.REPORTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid reports status transition",
  },

  [CODES.SCOUTING_ASSIGNMENTS_NOT_FOUND]: {
    status: 404,
    message: "ScoutingAssignments not found",
  },
  [CODES.SCOUTING_ASSIGNMENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid scouting-assignments status transition",
  },

  [CODES.SCOUTING_REPORTS_NOT_FOUND]: {
    status: 404,
    message: "ScoutingReports not found",
  },
  [CODES.SCOUTING_REPORTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid scouting-reports status transition",
  },

  [CODES.SHORTLISTS_NOT_FOUND]: {
    status: 404,
    message: "Shortlists not found",
  },
  [CODES.SHORTLISTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid shortlists status transition",
  },
  [CODES.SHORTLISTS_CLOSED]: {
    status: 409,
    message: "The shortlist is closed and its members cannot change",
  },
  [CODES.SHORTLISTS_TARGET_NOT_FOUND]: {
    status: 404,
    message: "The player is not on this shortlist",
  },

  [CODES.TARGETS_NOT_FOUND]: {
    status: 404,
    message: "Targets not found",
  },
  [CODES.TARGETS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid targets status transition",
  },

  [CODES.TRIALS_NOT_FOUND]: {
    status: 404,
    message: "Trials not found",
  },
  [CODES.TRIALS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid trials status transition",
  },

  [CODES.SCOUT_VIDEOS_NOT_FOUND]: {
    status: 404,
    message: "Scout video not found",
  },
  [CODES.SCOUT_OBSERVATIONS_NOT_FOUND]: {
    status: 404,
    message: "Video observation not found",
  },
  [CODES.EXTERNAL_PLAYERS_NOT_FOUND]: {
    status: 404,
    message: "External player not found",
  },
  [CODES.EXTERNAL_PLAYERS_PROVIDER_UNAVAILABLE]: {
    status: 503,
    message: "The external player data provider is not configured",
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
  code: RecruitErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
