import { MEDP_ERROR_CODES } from "./error-codes.ts";
import type { MedpErrorCode } from "./error-codes.ts";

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
  MedpErrorCode,
  ErrorCatalogueEntry
> = {
  [MEDP_ERROR_CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [MEDP_ERROR_CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [MEDP_ERROR_CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [MEDP_ERROR_CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [MEDP_ERROR_CODES.APPOINTMENT_NOT_FOUND]: {
    status: 404,
    message: "Appointment not found",
  },
  [MEDP_ERROR_CODES.APPOINTMENT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid appointment status transition",
  },

  [MEDP_ERROR_CODES.STAFF_ROSTER_NOT_FOUND]: {
    status: 404,
    message: "Staff roster entry not found",
  },

  [MEDP_ERROR_CODES.AVAILABILITY_FEED_NOT_FOUND]: {
    status: 404,
    message: "Availability feed entry not found",
  },
  [MEDP_ERROR_CODES.AVAILABILITY_FEED_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid availability feed status transition",
  },

  [MEDP_ERROR_CODES.CLEARANCE_REQUEST_NOT_FOUND]: {
    status: 404,
    message: "Clearance request not found",
  },
  [MEDP_ERROR_CODES.CLEARANCE_REQUEST_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid clearance request status transition",
  },

  [MEDP_ERROR_CODES.SCREENING_SCHEDULE_NOT_FOUND]: {
    status: 404,
    message: "Screening schedule not found",
  },
  [MEDP_ERROR_CODES.SCREENING_SCHEDULE_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid screening schedule status transition",
  },

  [MEDP_ERROR_CODES.MATCHDAY_COVER_NOT_FOUND]: {
    status: 404,
    message: "Matchday cover request not found",
  },
  [MEDP_ERROR_CODES.MATCHDAY_COVER_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid matchday cover status transition",
  },
  [MEDP_ERROR_CODES.MATCHDAY_COVER_STAFF_REQUIRED]: {
    status: 422,
    message: "Matchday cover confirmation requires an assigned staff member",
  },

  [MEDP_ERROR_CODES.TREATMENT_ROOM_NOT_FOUND]: {
    status: 404,
    message: "Treatment room booking not found",
  },
  [MEDP_ERROR_CODES.TREATMENT_ROOM_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid treatment room status transition",
  },
  [MEDP_ERROR_CODES.TREATMENT_ROOM_INVALID_WINDOW]: {
    status: 422,
    message: "Treatment room booking end must be after its start",
  },
  [MEDP_ERROR_CODES.TREATMENT_ROOM_OVERLAP]: {
    status: 409,
    message: "Treatment room is already booked for that window",
  },

  [MEDP_ERROR_CODES.SUPPLY_NOT_FOUND]: {
    status: 404,
    message: "Supply item not found",
  },
  [MEDP_ERROR_CODES.SUPPLY_INVALID_QUANTITY]: {
    status: 422,
    message: "Supply quantities cannot be negative",
  },

  [MEDP_ERROR_CODES.SYSTEM_LINK_NOT_FOUND]: {
    status: 404,
    message: "System link not found",
  },
  [MEDP_ERROR_CODES.SYSTEM_LINK_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid system link status transition",
  },
  [MEDP_ERROR_CODES.SYSTEM_LINK_DUPLICATE]: {
    status: 409,
    message: "An active link already exists for this external reference",
  },

  [MEDP_ERROR_CODES.COORDINATION_TASK_NOT_FOUND]: {
    status: 404,
    message: "Coordination task not found",
  },
  [MEDP_ERROR_CODES.COORDINATION_TASK_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid coordination task status transition",
  },

  [MEDP_ERROR_CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [MEDP_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [MEDP_ERROR_CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Transaction failed",
  },

  [MEDP_ERROR_CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [MEDP_ERROR_CODES.JOB_INVALID_PAYLOAD]: {
    status: 500,
    message: "Invalid job payload",
  },
  [MEDP_ERROR_CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [MEDP_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [MEDP_ERROR_CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(code: MedpErrorCode) {
  return ERROR_CATALOGUE[code];
}
