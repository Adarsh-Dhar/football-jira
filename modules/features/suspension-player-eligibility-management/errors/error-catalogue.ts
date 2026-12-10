import { ELIG_ERROR_CODES } from "./error-codes.ts";
import type { EligErrorCode } from "./error-codes.ts";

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
  EligErrorCode,
  ErrorCatalogueEntry
> = {
  [ELIG_ERROR_CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [ELIG_ERROR_CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [ELIG_ERROR_CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [ELIG_ERROR_CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [ELIG_ERROR_CODES.CARD_EVENT_NOT_FOUND]: {
    status: 404,
    message: "Card event not found",
  },

  [ELIG_ERROR_CODES.THRESHOLD_RULE_NOT_FOUND]: {
    status: 404,
    message: "Threshold rule not found",
  },
  [ELIG_ERROR_CODES.THRESHOLD_RULE_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid threshold rule status transition",
  },
  [ELIG_ERROR_CODES.THRESHOLD_RULE_VERSION_CONFLICT]: {
    status: 409,
    message: "An active threshold rule already exists for this competition version",
  },

  [ELIG_ERROR_CODES.SUSPENSION_NOT_FOUND]: {
    status: 404,
    message: "Suspension not found",
  },
  [ELIG_ERROR_CODES.SUSPENSION_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid suspension status transition",
  },
  [ELIG_ERROR_CODES.SUSPENSION_RULE_NOT_FOUND]: {
    status: 422,
    message: "No active threshold rule for this competition",
  },

  [ELIG_ERROR_CODES.SUSPENSION_MATCH_NOT_FOUND]: {
    status: 404,
    message: "Suspension match record not found",
  },
  [ELIG_ERROR_CODES.SUSPENSION_MATCH_ALREADY_SERVED]: {
    status: 422,
    message: "This suspension match has already been served",
  },

  [ELIG_ERROR_CODES.APPEAL_NOT_FOUND]: {
    status: 404,
    message: "Appeal not found",
  },
  [ELIG_ERROR_CODES.APPEAL_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid appeal status transition",
  },
  [ELIG_ERROR_CODES.APPEAL_DEADLINE_PASSED]: {
    status: 422,
    message: "Appeal deadline has passed",
  },
  [ELIG_ERROR_CODES.APPEAL_DUPLICATE]: {
    status: 409,
    message: "An appeal already exists for this suspension",
  },

  [ELIG_ERROR_CODES.ELIGIBILITY_CHECK_NOT_FOUND]: {
    status: 404,
    message: "Eligibility check not found",
  },
  [ELIG_ERROR_CODES.ELIGIBILITY_CHECK_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid eligibility check status transition",
  },

  [ELIG_ERROR_CODES.INTERNAL_RESTRICTION_NOT_FOUND]: {
    status: 404,
    message: "Internal restriction not found",
  },
  [ELIG_ERROR_CODES.INTERNAL_RESTRICTION_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid internal restriction status transition",
  },

  [ELIG_ERROR_CODES.SQUAD_ALERT_NOT_FOUND]: {
    status: 404,
    message: "Squad alert not found",
  },
  [ELIG_ERROR_CODES.SQUAD_ALERT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid squad alert status transition",
  },
  [ELIG_ERROR_CODES.SQUAD_ALERT_DUPLICATE]: {
    status: 409,
    message: "An open squad alert already exists for this fixture and player",
  },

  [ELIG_ERROR_CODES.REPORT_NOT_FOUND]: {
    status: 404,
    message: "Eligibility report not found",
  },
  [ELIG_ERROR_CODES.REPORT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid report status transition",
  },

  [ELIG_ERROR_CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [ELIG_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [ELIG_ERROR_CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Transaction failed",
  },

  [ELIG_ERROR_CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [ELIG_ERROR_CODES.JOB_INVALID_PAYLOAD]: {
    status: 400,
    message: "Invalid job payload",
  },
  [ELIG_ERROR_CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [ELIG_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [ELIG_ERROR_CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(
  code: EligErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
