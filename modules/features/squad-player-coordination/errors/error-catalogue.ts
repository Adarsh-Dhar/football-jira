import { SQUAD_ERROR_CODES } from "./error-codes.ts";
import type { SquadErrorCode } from "./error-codes.ts";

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
  SquadErrorCode,
  ErrorCatalogueEntry
> = {
  [SQUAD_ERROR_CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [SQUAD_ERROR_CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [SQUAD_ERROR_CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [SQUAD_ERROR_CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [SQUAD_ERROR_CODES.PLAYER_NOT_FOUND]: {
    status: 404,
    message: "Player not found",
  },
  [SQUAD_ERROR_CODES.PLAYER_INVALID_STATUS]: {
    status: 422,
    message: "Invalid player status transition",
  },
  [SQUAD_ERROR_CODES.PLAYER_SQUAD_NUMBER_CONFLICT]: {
    status: 409,
    message: "Squad number is already assigned to another player",
  },

  [SQUAD_ERROR_CODES.SQUAD_NOT_FOUND]: {
    status: 404,
    message: "Squad not found",
  },
  [SQUAD_ERROR_CODES.SQUAD_INVALID_STATUS]: {
    status: 422,
    message: "Invalid squad status transition",
  },
  [SQUAD_ERROR_CODES.SQUAD_DUPLICATE]: {
    status: 409,
    message: "A squad with this name already exists for the season",
  },

  [SQUAD_ERROR_CODES.MEMBERSHIP_NOT_FOUND]: {
    status: 404,
    message: "Squad membership not found",
  },
  [SQUAD_ERROR_CODES.MEMBERSHIP_INVALID_STATUS]: {
    status: 422,
    message: "Invalid membership status transition",
  },
  [SQUAD_ERROR_CODES.MEMBERSHIP_ALREADY_ACTIVE]: {
    status: 409,
    message: "Player already has an active membership in this squad",
  },
  [SQUAD_ERROR_CODES.MEMBERSHIP_SQUAD_NOT_ACTIVE]: {
    status: 422,
    message: "Membership requires an active squad",
  },
  [SQUAD_ERROR_CODES.MEMBERSHIP_PLAYER_NOT_ACTIVE]: {
    status: 422,
    message: "Membership requires an active player",
  },

  [SQUAD_ERROR_CODES.AVAILABILITY_NOT_FOUND]: {
    status: 404,
    message: "Availability record not found",
  },
  [SQUAD_ERROR_CODES.AVAILABILITY_INVALID_STATUS]: {
    status: 422,
    message: "Invalid availability record status transition",
  },
  [SQUAD_ERROR_CODES.AVAILABILITY_SUPERSEDED]: {
    status: 422,
    message: "Availability record has been superseded",
  },
  [SQUAD_ERROR_CODES.AVAILABILITY_PLAYER_NOT_FOUND]: {
    status: 404,
    message: "Player not found",
  },

  [SQUAD_ERROR_CODES.SELECTION_NOT_FOUND]: {
    status: 404,
    message: "Squad selection not found",
  },
  [SQUAD_ERROR_CODES.SELECTION_INVALID_STATUS]: {
    status: 422,
    message: "Invalid selection status transition",
  },
  [SQUAD_ERROR_CODES.SELECTION_DUPLICATE]: {
    status: 409,
    message: "Player already has a selection for this fixture",
  },
  [SQUAD_ERROR_CODES.SELECTION_PLAYER_UNAVAILABLE]: {
    status: 422,
    message: "Player is not available for selection",
  },
  [SQUAD_ERROR_CODES.SELECTION_PLAYER_NOT_FOUND]: {
    status: 404,
    message: "Player not found",
  },

  [SQUAD_ERROR_CODES.ONBOARDING_TASK_NOT_FOUND]: {
    status: 404,
    message: "Onboarding task not found",
  },
  [SQUAD_ERROR_CODES.ONBOARDING_TASK_INVALID_STATUS]: {
    status: 422,
    message: "Invalid onboarding task status transition",
  },
  [SQUAD_ERROR_CODES.ONBOARDING_TASK_PLAYER_NOT_FOUND]: {
    status: 404,
    message: "Player not found",
  },

  [SQUAD_ERROR_CODES.CALENDAR_NOT_FOUND]: {
    status: 404,
    message: "Calendar entry not found",
  },
  [SQUAD_ERROR_CODES.CALENDAR_INVALID_RANGE]: {
    status: 422,
    message: "Invalid calendar date or time range",
  },
  [SQUAD_ERROR_CODES.CALENDAR_PLAYER_NOT_FOUND]: {
    status: 404,
    message: "Player not found",
  },

  [SQUAD_ERROR_CODES.EMERGENCY_CONTACT_NOT_FOUND]: {
    status: 404,
    message: "Emergency contact not found",
  },
  [SQUAD_ERROR_CODES.EMERGENCY_CONTACT_PLAYER_NOT_FOUND]: {
    status: 404,
    message: "Player not found",
  },

  [SQUAD_ERROR_CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [SQUAD_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [SQUAD_ERROR_CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Transaction failed",
  },

  [SQUAD_ERROR_CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [SQUAD_ERROR_CODES.JOB_INVALID_PAYLOAD]: {
    status: 400,
    message: "Invalid job payload",
  },
  [SQUAD_ERROR_CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [SQUAD_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [SQUAD_ERROR_CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(
  code: SquadErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
