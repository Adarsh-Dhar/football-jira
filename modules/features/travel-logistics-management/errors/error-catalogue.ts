import { LOGI_ERROR_CODES as CODES } from "./error-codes.ts";
import type { LogiErrorCode } from "./error-codes.ts";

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
  LogiErrorCode,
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

  [CODES.BOOKINGS_NOT_FOUND]: {
    status: 404,
    message: "Bookings not found",
  },
  [CODES.BOOKINGS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid bookings status transition",
  },

  [CODES.DISRUPTIONS_NOT_FOUND]: {
    status: 404,
    message: "Disruptions not found",
  },
  [CODES.DISRUPTIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid disruptions status transition",
  },

  [CODES.EQUIPMENT_SHIPMENTS_NOT_FOUND]: {
    status: 404,
    message: "EquipmentShipments not found",
  },
  [CODES.EQUIPMENT_SHIPMENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid equipment-shipments status transition",
  },

  [CODES.ITINERARIES_NOT_FOUND]: {
    status: 404,
    message: "Itineraries not found",
  },
  [CODES.ITINERARIES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid itineraries status transition",
  },

  [CODES.TRANSFERS_NOT_FOUND]: {
    status: 404,
    message: "Transfers not found",
  },
  [CODES.TRANSFERS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid transfers status transition",
  },

  [CODES.TRAVEL_DOCUMENTS_NOT_FOUND]: {
    status: 404,
    message: "TravelDocuments not found",
  },
  [CODES.TRAVEL_DOCUMENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid travel-documents status transition",
  },

  [CODES.TRAVEL_SAFETY_PLANS_NOT_FOUND]: {
    status: 404,
    message: "TravelSafetyPlans not found",
  },
  [CODES.TRAVEL_SAFETY_PLANS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid travel-safety-plans status transition",
  },

  [CODES.TRAVELLER_MANIFEST_NOT_FOUND]: {
    status: 404,
    message: "TravellerManifest not found",
  },
  [CODES.TRAVELLER_MANIFEST_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid traveller-manifest status transition",
  },

  [CODES.TRIPS_NOT_FOUND]: {
    status: 404,
    message: "Trips not found",
  },
  [CODES.TRIPS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid trips status transition",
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
  code: LogiErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
