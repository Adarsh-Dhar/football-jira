import { ACADEMY_ERROR_CODES } from "./error-codes.ts";
import type { AcademyErrorCode } from "./error-codes.ts";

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
  AcademyErrorCode,
  ErrorCatalogueEntry
> = {
  [ACADEMY_ERROR_CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [ACADEMY_ERROR_CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [ACADEMY_ERROR_CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [ACADEMY_ERROR_CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [ACADEMY_ERROR_CODES.PLAYER_NOT_FOUND]: {
    status: 404,
    message: "Player not found",
  },
  [ACADEMY_ERROR_CODES.PLAYER_ALREADY_EXISTS]: {
    status: 409,
    message: "Player already exists",
  },
  [ACADEMY_ERROR_CODES.PLAYER_INVALID_STATUS]: {
    status: 422,
    message: "Invalid player status transition",
  },

  [ACADEMY_ERROR_CODES.GUARDIAN_NOT_FOUND]: {
    status: 404,
    message: "Guardian not found",
  },
  [ACADEMY_ERROR_CODES.GUARDIAN_RELATIONSHIP_INVALID]: {
    status: 422,
    message: "Invalid guardian relationship",
  },

  [ACADEMY_ERROR_CODES.CONSENT_REQUIRED]: {
    status: 403,
    message: "Guardian consent is required",
  },
  [ACADEMY_ERROR_CODES.CONSENT_EXPIRED]: {
    status: 403,
    message: "Guardian consent has expired",
  },
  [ACADEMY_ERROR_CODES.CONSENT_WITHDRAWN]: {
    status: 403,
    message: "Guardian consent has been withdrawn",
  },

  [ACADEMY_ERROR_CODES.TEAM_NOT_FOUND]: {
    status: 404,
    message: "Team not found",
  },
  [ACADEMY_ERROR_CODES.TEAM_INVALID_ROSTER]: {
    status: 422,
    message: "Invalid team roster",
  },
  [ACADEMY_ERROR_CODES.TEAM_ASSIGNMENT_CONFLICT]: {
    status: 409,
    message: "Conflicting team assignment",
  },

  [ACADEMY_ERROR_CODES.COACH_NOT_FOUND]: {
    status: 404,
    message: "Coach not found",
  },
  [ACADEMY_ERROR_CODES.COACH_QUALIFICATION_UNVERIFIED]: {
    status: 422,
    message: "Coach qualification is not verified",
  },
  [ACADEMY_ERROR_CODES.COACH_ASSIGNMENT_INVALID]: {
    status: 422,
    message: "Invalid coach assignment",
  },

  [ACADEMY_ERROR_CODES.TRAINING_SESSION_NOT_FOUND]: {
    status: 404,
    message: "Training session not found",
  },
  [ACADEMY_ERROR_CODES.TRAINING_SESSION_CONFLICT]: {
    status: 409,
    message: "Conflicting training session schedule",
  },
  [ACADEMY_ERROR_CODES.TRAINING_SESSION_CANCELLED]: {
    status: 409,
    message: "Training session is cancelled",
  },

  [ACADEMY_ERROR_CODES.ATTENDANCE_ALREADY_RECORDED]: {
    status: 409,
    message: "Attendance already recorded",
  },
  [ACADEMY_ERROR_CODES.ATTENDANCE_INVALID_STATUS]: {
    status: 422,
    message: "Invalid attendance status",
  },
  [ACADEMY_ERROR_CODES.ATTENDANCE_REGISTER_MISSING]: {
    status: 404,
    message: "Attendance register not found",
  },

  [ACADEMY_ERROR_CODES.DEVELOPMENT_PLAN_NOT_FOUND]: {
    status: 404,
    message: "Development plan not found",
  },
  [ACADEMY_ERROR_CODES.DEVELOPMENT_GOAL_TRANSITION_INVALID]: {
    status: 422,
    message: "Invalid development goal transition",
  },
  [ACADEMY_ERROR_CODES.DEVELOPMENT_REVIEW_OVERDUE]: {
    status: 422,
    message: "Development review is overdue",
  },

  [ACADEMY_ERROR_CODES.ASSESSMENT_NOT_FOUND]: {
    status: 404,
    message: "Assessment not found",
  },
  [ACADEMY_ERROR_CODES.ASSESSMENT_TEMPLATE_UNAVAILABLE]: {
    status: 422,
    message: "Assessment template is unavailable",
  },
  [ACADEMY_ERROR_CODES.ASSESSMENT_MISSING_ASSESSOR]: {
    status: 422,
    message: "Assessment is missing an assessor",
  },

  [ACADEMY_ERROR_CODES.TRIAL_NOT_FOUND]: {
    status: 404,
    message: "Trial application not found",
  },
  [ACADEMY_ERROR_CODES.TRIAL_DUPLICATE_APPLICATION]: {
    status: 409,
    message: "Duplicate trial application",
  },
  [ACADEMY_ERROR_CODES.TRIAL_MISSING_FEEDBACK]: {
    status: 422,
    message: "Trial feedback is missing",
  },

  [ACADEMY_ERROR_CODES.REGISTRATION_NOT_FOUND]: {
    status: 404,
    message: "Registration not found",
  },
  [ACADEMY_ERROR_CODES.REGISTRATION_INCOMPLETE]: {
    status: 422,
    message: "Registration is incomplete",
  },
  [ACADEMY_ERROR_CODES.REGISTRATION_INELIGIBLE]: {
    status: 422,
    message: "Player is not eligible for registration",
  },
  [ACADEMY_ERROR_CODES.REGISTRATION_INVALID_RENEWAL]: {
    status: 422,
    message: "Invalid registration renewal",
  },

  [ACADEMY_ERROR_CODES.CONTRACT_NOT_FOUND]: {
    status: 404,
    message: "Contract not found",
  },
  [ACADEMY_ERROR_CODES.CONTRACT_APPROVAL_MISSING]: {
    status: 422,
    message: "Contract approval is missing",
  },
  [ACADEMY_ERROR_CODES.CONTRACT_SIGNATURE_FAILED]: {
    status: 502,
    message: "Contract signature failed",
  },

  [ACADEMY_ERROR_CODES.PATHWAY_TRANSITION_INVALID]: {
    status: 422,
    message: "Invalid pathway transition",
  },
  [ACADEMY_ERROR_CODES.PATHWAY_APPROVAL_MISSING]: {
    status: 422,
    message: "Pathway transition approval is missing",
  },
  [ACADEMY_ERROR_CODES.PATHWAY_STAGE_INVALID]: {
    status: 422,
    message: "Invalid pathway stage",
  },

  [ACADEMY_ERROR_CODES.SAFEGUARDING_ACCESS_DENIED]: {
    status: 403,
    message: "Safeguarding access denied",
  },
  [ACADEMY_ERROR_CODES.SAFEGUARDING_CASE_TRANSITION_INVALID]: {
    status: 422,
    message: "Invalid safeguarding case transition",
  },

  [ACADEMY_ERROR_CODES.DOCUMENT_NOT_FOUND]: {
    status: 404,
    message: "Document not found",
  },
  [ACADEMY_ERROR_CODES.DOCUMENT_INVALID]: {
    status: 422,
    message: "Document is invalid",
  },
  [ACADEMY_ERROR_CODES.DOCUMENT_UPLOAD_TOO_LARGE]: {
    status: 413,
    message: "Document exceeds the maximum upload size",
  },
  [ACADEMY_ERROR_CODES.DOCUMENT_VERIFICATION_FAILED]: {
    status: 422,
    message: "Document verification failed",
  },
  [ACADEMY_ERROR_CODES.DOCUMENT_EXPIRED]: {
    status: 422,
    message: "Document has expired",
  },

  [ACADEMY_ERROR_CODES.INTEGRATION_UNAVAILABLE]: {
    status: 503,
    message: "Integration provider is unavailable",
  },
  [ACADEMY_ERROR_CODES.INTEGRATION_REJECTED]: {
    status: 502,
    message: "Integration provider rejected the request",
  },
  [ACADEMY_ERROR_CODES.INTEGRATION_TOKEN_FAILURE]: {
    status: 502,
    message: "Integration authentication failed",
  },
  [ACADEMY_ERROR_CODES.WEBHOOK_VALIDATION_FAILED]: {
    status: 400,
    message: "Webhook signature validation failed",
  },

  [ACADEMY_ERROR_CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [ACADEMY_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [ACADEMY_ERROR_CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Database transaction failed",
  },

  [ACADEMY_ERROR_CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [ACADEMY_ERROR_CODES.JOB_INVALID_PAYLOAD]: {
    status: 400,
    message: "Invalid job payload",
  },
  [ACADEMY_ERROR_CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [ACADEMY_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [ACADEMY_ERROR_CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(
  code: AcademyErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
