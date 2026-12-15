import { FIXTURE_ERROR_CODES } from "./error-codes.ts";
import type { FixtureErrorCode } from "./error-codes.ts";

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
  FixtureErrorCode,
  ErrorCatalogueEntry
> = {
  [FIXTURE_ERROR_CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [FIXTURE_ERROR_CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [FIXTURE_ERROR_CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [FIXTURE_ERROR_CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [FIXTURE_ERROR_CODES.COMPETITION_NOT_FOUND]: {
    status: 404,
    message: "Competition not found",
  },
  [FIXTURE_ERROR_CODES.COMPETITION_INVALID_STATUS]: {
    status: 422,
    message: "Invalid competition status transition",
  },

  [FIXTURE_ERROR_CODES.FIXTURE_NOT_FOUND]: {
    status: 404,
    message: "Fixture not found",
  },
  [FIXTURE_ERROR_CODES.FIXTURE_INVALID_STATUS]: {
    status: 422,
    message: "Invalid fixture status transition",
  },
  [FIXTURE_ERROR_CODES.FIXTURE_SCHEDULE_CONFLICT]: {
    status: 409,
    message: "Conflicting fixture schedule",
  },

  [FIXTURE_ERROR_CODES.MATCHWEEK_NOT_FOUND]: {
    status: 404,
    message: "Matchweek not found",
  },
  [FIXTURE_ERROR_CODES.MATCHWEEK_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid matchweek status transition",
  },
  [FIXTURE_ERROR_CODES.MATCHWEEK_INVALID_DATES]: {
    status: 422,
    message: "Matchweek end date must be on or after its start date",
  },

  [FIXTURE_ERROR_CODES.MATCHWEEK_TASK_NOT_FOUND]: {
    status: 404,
    message: "Matchweek task not found",
  },
  [FIXTURE_ERROR_CODES.MATCHWEEK_TASK_INVALID_STATUS]: {
    status: 422,
    message: "Invalid matchweek task status transition",
  },

  [FIXTURE_ERROR_CODES.KICKOFF_CHANGE_NOT_FOUND]: {
    status: 404,
    message: "Kickoff change not found",
  },
  [FIXTURE_ERROR_CODES.KICKOFF_CHANGE_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid kickoff change status transition",
  },
  [FIXTURE_ERROR_CODES.KICKOFF_CHANGE_FIXTURE_NOT_EDITABLE]: {
    status: 422,
    message: "Fixture kickoff can no longer be changed",
  },

  [FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_NOT_FOUND]: {
    status: 404,
    message: "Matchday squad selection not found",
  },
  [FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid matchday squad status transition",
  },
  [FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_FIXTURE_NOT_SELECTABLE]: {
    status: 422,
    message: "Squad selection is not allowed for this fixture",
  },
  [FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_PLAYER_INELIGIBLE]: {
    status: 422,
    message: "Player is not eligible for matchday selection",
  },

  [FIXTURE_ERROR_CODES.MATCH_REPORT_NOT_FOUND]: {
    status: 404,
    message: "Match report not found",
  },
  [FIXTURE_ERROR_CODES.MATCH_REPORT_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid match report status transition",
  },
  [FIXTURE_ERROR_CODES.MATCH_REPORT_FIXTURE_NOT_READY]: {
    status: 422,
    message: "Match report requires a played fixture",
  },

  [FIXTURE_ERROR_CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [FIXTURE_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [FIXTURE_ERROR_CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Transaction failed",
  },

  [FIXTURE_ERROR_CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [FIXTURE_ERROR_CODES.JOB_INVALID_PAYLOAD]: {
    status: 500,
    message: "Invalid job payload",
  },
  [FIXTURE_ERROR_CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [FIXTURE_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [FIXTURE_ERROR_CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(code: FixtureErrorCode) {
  return ERROR_CATALOGUE[code];
}
