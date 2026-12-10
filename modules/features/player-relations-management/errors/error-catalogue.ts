import { REL_ERROR_CODES as CODES } from "./error-codes.ts";
import type { RelErrorCode } from "./error-codes.ts";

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
  RelErrorCode,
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

  [CODES.AGENT_COMMUNICATIONS_NOT_FOUND]: {
    status: 404,
    message: "AgentCommunications not found",
  },

  [CODES.CONCERNS_REQUESTS_NOT_FOUND]: {
    status: 404,
    message: "ConcernsRequests not found",
  },
  [CODES.CONCERNS_REQUESTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid concerns-requests status transition",
  },

  [CODES.CONTRACT_DISCUSSIONS_NOT_FOUND]: {
    status: 404,
    message: "ContractDiscussions not found",
  },
  [CODES.CONTRACT_DISCUSSIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid contract-discussions status transition",
  },

  [CODES.DEVELOPMENT_OBJECTIVES_NOT_FOUND]: {
    status: 404,
    message: "DevelopmentObjectives not found",
  },
  [CODES.DEVELOPMENT_OBJECTIVES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid development-objectives status transition",
  },

  [CODES.EXIT_INTERVIEWS_NOT_FOUND]: {
    status: 404,
    message: "ExitInterviews not found",
  },
  [CODES.EXIT_INTERVIEWS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid exit-interviews status transition",
  },

  [CODES.FEEDBACK_SESSIONS_NOT_FOUND]: {
    status: 404,
    message: "FeedbackSessions not found",
  },
  [CODES.FEEDBACK_SESSIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid feedback-sessions status transition",
  },

  [CODES.GRIEVANCES_NOT_FOUND]: {
    status: 404,
    message: "Grievances not found",
  },
  [CODES.GRIEVANCES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid grievances status transition",
  },

  [CODES.LEADERSHIP_GROUP_NOT_FOUND]: {
    status: 404,
    message: "LeadershipGroup not found",
  },
  [CODES.LEADERSHIP_GROUP_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid leadership-group status transition",
  },

  [CODES.MEETINGS_NOT_FOUND]: {
    status: 404,
    message: "Meetings not found",
  },
  [CODES.MEETINGS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid meetings status transition",
  },

  [CODES.MENTORING_NOT_FOUND]: {
    status: 404,
    message: "Mentoring not found",
  },
  [CODES.MENTORING_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid mentoring status transition",
  },

  [CODES.RECOGNITIONS_NOT_FOUND]: {
    status: 404,
    message: "Recognitions not found",
  },

  [CODES.SURVEY_RESPONSES_NOT_FOUND]: {
    status: 404,
    message: "SurveyResponses not found",
  },

  [CODES.SURVEYS_NOT_FOUND]: {
    status: 404,
    message: "Surveys not found",
  },
  [CODES.SURVEYS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid surveys status transition",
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
  code: RelErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
