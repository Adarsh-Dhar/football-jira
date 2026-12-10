import { TACT_ERROR_CODES } from "./error-codes.ts";
import type { TactErrorCode } from "./error-codes.ts";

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
  TactErrorCode,
  ErrorCatalogueEntry
> = {
  [TACT_ERROR_CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [TACT_ERROR_CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [TACT_ERROR_CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [TACT_ERROR_CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [TACT_ERROR_CODES.GAME_PLAN_NOT_FOUND]: {
    status: 404,
    message: "Game plan not found",
  },
  [TACT_ERROR_CODES.GAME_PLAN_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid game plan status transition",
  },

  [TACT_ERROR_CODES.FORMATION_NOT_FOUND]: {
    status: 404,
    message: "Formation not found",
  },
  [TACT_ERROR_CODES.FORMATION_INVALID_STATUS]: {
    status: 422,
    message: "Invalid formation status transition",
  },

  [TACT_ERROR_CODES.SET_PIECE_NOT_FOUND]: {
    status: 404,
    message: "Set piece not found",
  },

  [TACT_ERROR_CODES.OPPOSITION_ANALYSIS_NOT_FOUND]: {
    status: 404,
    message: "Opposition analysis not found",
  },

  [TACT_ERROR_CODES.PLAYER_ROLE_NOT_FOUND]: {
    status: 404,
    message: "Player role not found",
  },
  [TACT_ERROR_CODES.PLAYER_ROLE_DUPLICATE]: {
    status: 409,
    message: "Player already has a role in this game plan",
  },
  [TACT_ERROR_CODES.PLAYER_ROLE_PLAN_NOT_EDITABLE]: {
    status: 422,
    message: "Game plan is archived and can no longer be edited",
  },

  [TACT_ERROR_CODES.LINEUP_NOT_FOUND]: {
    status: 404,
    message: "Lineup not found",
  },
  [TACT_ERROR_CODES.LINEUP_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid lineup status transition",
  },
  [TACT_ERROR_CODES.LINEUP_PLAN_NOT_EDITABLE]: {
    status: 422,
    message: "Game plan is archived and can no longer be edited",
  },

  [TACT_ERROR_CODES.VIDEO_SESSION_NOT_FOUND]: {
    status: 404,
    message: "Video session not found",
  },
  [TACT_ERROR_CODES.VIDEO_SESSION_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid video session status transition",
  },

  [TACT_ERROR_CODES.DECISION_NOT_FOUND]: {
    status: 404,
    message: "Decision not found",
  },
  [TACT_ERROR_CODES.DECISION_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid decision status transition",
  },
  [TACT_ERROR_CODES.DECISION_NOT_EDITABLE]: {
    status: 422,
    message: "Decision has been finalised and can no longer be edited",
  },

  [TACT_ERROR_CODES.DECISION_OPTION_NOT_FOUND]: {
    status: 404,
    message: "Decision option not found",
  },
  [TACT_ERROR_CODES.DECISION_OPTION_DECISION_LOCKED]: {
    status: 422,
    message: "Decision has been finalised; options are locked",
  },

  [TACT_ERROR_CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [TACT_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [TACT_ERROR_CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Transaction failed",
  },

  [TACT_ERROR_CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [TACT_ERROR_CODES.JOB_INVALID_PAYLOAD]: {
    status: 500,
    message: "Invalid job payload",
  },
  [TACT_ERROR_CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [TACT_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [TACT_ERROR_CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(code: TactErrorCode) {
  return ERROR_CATALOGUE[code];
}
