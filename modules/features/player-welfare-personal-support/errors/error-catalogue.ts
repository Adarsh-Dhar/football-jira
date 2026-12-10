import { WELF_ERROR_CODES as CODES } from "./error-codes.ts";
import type { WelfErrorCode } from "./error-codes.ts";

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
  WelfErrorCode,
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

  [CODES.CAREER_DEVELOPMENT_NOT_FOUND]: {
    status: 404,
    message: "CareerDevelopment not found",
  },
  [CODES.CAREER_DEVELOPMENT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid career-development status transition",
  },

  [CODES.CHECK_INS_NOT_FOUND]: {
    status: 404,
    message: "CheckIns not found",
  },
  [CODES.CHECK_INS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid check-ins status transition",
  },

  [CODES.COUNSELLING_APPOINTMENTS_NOT_FOUND]: {
    status: 404,
    message: "CounsellingAppointments not found",
  },
  [CODES.COUNSELLING_APPOINTMENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid counselling-appointments status transition",
  },

  [CODES.FAMILY_SUPPORT_NOT_FOUND]: {
    status: 404,
    message: "FamilySupport not found",
  },
  [CODES.FAMILY_SUPPORT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid family-support status transition",
  },

  [CODES.FINANCIAL_EDUCATION_NOT_FOUND]: {
    status: 404,
    message: "FinancialEducation not found",
  },

  [CODES.GRIEVANCES_NOT_FOUND]: {
    status: 404,
    message: "Grievances not found",
  },
  [CODES.GRIEVANCES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid grievances status transition",
  },

  [CODES.LANGUAGE_SUPPORT_NOT_FOUND]: {
    status: 404,
    message: "LanguageSupport not found",
  },
  [CODES.LANGUAGE_SUPPORT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid language-support status transition",
  },

  [CODES.PROFILES_NOT_FOUND]: {
    status: 404,
    message: "Profiles not found",
  },
  [CODES.PROFILES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid profiles status transition",
  },

  [CODES.RELOCATION_ASSISTANCE_NOT_FOUND]: {
    status: 404,
    message: "RelocationAssistance not found",
  },
  [CODES.RELOCATION_ASSISTANCE_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid relocation-assistance status transition",
  },

  [CODES.RETIREMENT_TRANSITION_NOT_FOUND]: {
    status: 404,
    message: "RetirementTransition not found",
  },
  [CODES.RETIREMENT_TRANSITION_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid retirement-transition status transition",
  },

  [CODES.SUPPORT_REQUESTS_NOT_FOUND]: {
    status: 404,
    message: "SupportRequests not found",
  },
  [CODES.SUPPORT_REQUESTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid support-requests status transition",
  },

  [CODES.WORKLOAD_CONCERNS_NOT_FOUND]: {
    status: 404,
    message: "WorkloadConcerns not found",
  },
  [CODES.WORKLOAD_CONCERNS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid workload-concerns status transition",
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
  code: WelfErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
