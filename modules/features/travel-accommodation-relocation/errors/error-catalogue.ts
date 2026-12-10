import { ACCOM_ERROR_CODES as CODES } from "./error-codes.ts";
import type { AccomErrorCode } from "./error-codes.ts";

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
  AccomErrorCode,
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

  [CODES.ACCOMMODATIONS_NOT_FOUND]: {
    status: 404,
    message: "Accommodations not found",
  },
  [CODES.ACCOMMODATIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid accommodations status transition",
  },

  [CODES.FAMILY_TRAVEL_NOT_FOUND]: {
    status: 404,
    message: "FamilyTravel not found",
  },
  [CODES.FAMILY_TRAVEL_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid family-travel status transition",
  },

  [CODES.HOUSING_SUPPORT_NOT_FOUND]: {
    status: 404,
    message: "HousingSupport not found",
  },
  [CODES.HOUSING_SUPPORT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid housing-support status transition",
  },

  [CODES.RELOCATION_CASES_NOT_FOUND]: {
    status: 404,
    message: "RelocationCases not found",
  },
  [CODES.RELOCATION_CASES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid relocation-cases status transition",
  },

  [CODES.RELOCATION_TASKS_NOT_FOUND]: {
    status: 404,
    message: "RelocationTasks not found",
  },
  [CODES.RELOCATION_TASKS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid relocation-tasks status transition",
  },

  [CODES.RESERVATIONS_NOT_FOUND]: {
    status: 404,
    message: "Reservations not found",
  },
  [CODES.RESERVATIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid reservations status transition",
  },

  [CODES.ROOM_ALLOCATIONS_NOT_FOUND]: {
    status: 404,
    message: "RoomAllocations not found",
  },

  [CODES.VISA_APPLICATIONS_NOT_FOUND]: {
    status: 404,
    message: "VisaApplications not found",
  },
  [CODES.VISA_APPLICATIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid visa-applications status transition",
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
  code: AccomErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
