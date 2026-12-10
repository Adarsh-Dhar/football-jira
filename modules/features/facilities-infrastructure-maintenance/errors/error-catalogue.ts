import { FAC_ERROR_CODES as CODES } from "./error-codes.ts";
import type { FacErrorCode } from "./error-codes.ts";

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
  FacErrorCode,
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

  [CODES.ASSETS_NOT_FOUND]: {
    status: 404,
    message: "Assets not found",
  },
  [CODES.ASSETS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid assets status transition",
  },

  [CODES.BOOKINGS_NOT_FOUND]: {
    status: 404,
    message: "Bookings not found",
  },
  [CODES.BOOKINGS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid bookings status transition",
  },

  [CODES.CLEANING_SCHEDULES_NOT_FOUND]: {
    status: 404,
    message: "CleaningSchedules not found",
  },
  [CODES.CLEANING_SCHEDULES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid cleaning-schedules status transition",
  },

  [CODES.CONTRACTORS_NOT_FOUND]: {
    status: 404,
    message: "Contractors not found",
  },
  [CODES.CONTRACTORS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid contractors status transition",
  },

  [CODES.FACILITIES_NOT_FOUND]: {
    status: 404,
    message: "Facilities not found",
  },
  [CODES.FACILITIES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid facilities status transition",
  },

  [CODES.INCIDENTS_NOT_FOUND]: {
    status: 404,
    message: "Incidents not found",
  },
  [CODES.INCIDENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid incidents status transition",
  },

  [CODES.INSPECTIONS_NOT_FOUND]: {
    status: 404,
    message: "Inspections not found",
  },
  [CODES.INSPECTIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid inspections status transition",
  },

  [CODES.MAINTENANCE_SCHEDULES_NOT_FOUND]: {
    status: 404,
    message: "MaintenanceSchedules not found",
  },
  [CODES.MAINTENANCE_SCHEDULES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid maintenance-schedules status transition",
  },

  [CODES.REPAIR_REQUESTS_NOT_FOUND]: {
    status: 404,
    message: "RepairRequests not found",
  },
  [CODES.REPAIR_REQUESTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid repair-requests status transition",
  },

  [CODES.VEHICLES_NOT_FOUND]: {
    status: 404,
    message: "Vehicles not found",
  },
  [CODES.VEHICLES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid vehicles status transition",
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
  code: FacErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
