import { COMP_ERROR_CODES as CODES } from "./error-codes.ts";
import type { CompErrorCode } from "./error-codes.ts";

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
  CompErrorCode,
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

  [CODES.ADMIN_REPORTS_NOT_FOUND]: {
    status: 404,
    message: "AdminReports not found",
  },
  [CODES.ADMIN_REPORTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid admin-reports status transition",
  },

  [CODES.APPEAL_DEADLINES_NOT_FOUND]: {
    status: 404,
    message: "AppealDeadlines not found",
  },
  [CODES.APPEAL_DEADLINES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid appeal-deadlines status transition",
  },

  [CODES.COMPETITION_REGISTRATIONS_NOT_FOUND]: {
    status: 404,
    message: "CompetitionRegistrations not found",
  },
  [CODES.COMPETITION_REGISTRATIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid competition-registrations status transition",
  },

  [CODES.COMPETITION_RULES_NOT_FOUND]: {
    status: 404,
    message: "CompetitionRules not found",
  },
  [CODES.COMPETITION_RULES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid competition-rules status transition",
  },

  [CODES.CORRESPONDENCE_NOT_FOUND]: {
    status: 404,
    message: "Correspondence not found",
  },

  [CODES.DEADLINES_NOT_FOUND]: {
    status: 404,
    message: "Deadlines not found",
  },
  [CODES.DEADLINES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid deadlines status transition",
  },

  [CODES.DISCIPLINARY_NOTICES_NOT_FOUND]: {
    status: 404,
    message: "DisciplinaryNotices not found",
  },
  [CODES.DISCIPLINARY_NOTICES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid disciplinary-notices status transition",
  },

  [CODES.ELIGIBILITY_CHECKS_NOT_FOUND]: {
    status: 404,
    message: "EligibilityChecks not found",
  },
  [CODES.ELIGIBILITY_CHECKS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid eligibility-checks status transition",
  },

  [CODES.MATCH_DOCUMENTS_NOT_FOUND]: {
    status: 404,
    message: "MatchDocuments not found",
  },
  [CODES.MATCH_DOCUMENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid match-documents status transition",
  },

  [CODES.MATCH_OFFICIALS_NOT_FOUND]: {
    status: 404,
    message: "MatchOfficials not found",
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
  code: CompErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
