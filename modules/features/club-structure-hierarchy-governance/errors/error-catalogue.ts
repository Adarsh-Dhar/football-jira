import { GOV_ERROR_CODES as CODES } from "./error-codes.ts";
import type { GovErrorCode } from "./error-codes.ts";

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
  GovErrorCode,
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

  [CODES.BOARD_REPORTS_NOT_FOUND]: {
    status: 404,
    message: "BoardReports not found",
  },
  [CODES.BOARD_REPORTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid board-reports status transition",
  },

  [CODES.DECISION_RIGHTS_NOT_FOUND]: {
    status: 404,
    message: "DecisionRights not found",
  },

  [CODES.DELEGATIONS_NOT_FOUND]: {
    status: 404,
    message: "Delegations not found",
  },
  [CODES.DELEGATIONS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid delegations status transition",
  },

  [CODES.GOVERNANCE_CALENDAR_NOT_FOUND]: {
    status: 404,
    message: "GovernanceCalendar not found",
  },
  [CODES.GOVERNANCE_CALENDAR_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid governance-calendar status transition",
  },

  [CODES.ORG_CHANGES_NOT_FOUND]: {
    status: 404,
    message: "OrgChanges not found",
  },

  [CODES.ORGANISATION_UNITS_NOT_FOUND]: {
    status: 404,
    message: "OrganisationUnits not found",
  },
  [CODES.ORGANISATION_UNITS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid organisation-units status transition",
  },

  [CODES.POLICIES_NOT_FOUND]: {
    status: 404,
    message: "Policies not found",
  },
  [CODES.POLICIES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid policies status transition",
  },

  [CODES.RACI_ASSIGNMENTS_NOT_FOUND]: {
    status: 404,
    message: "RaciAssignments not found",
  },

  [CODES.ROLE_ASSIGNMENTS_NOT_FOUND]: {
    status: 404,
    message: "RoleAssignments not found",
  },
  [CODES.ROLE_ASSIGNMENTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid role-assignments status transition",
  },

  [CODES.ROLES_NOT_FOUND]: {
    status: 404,
    message: "Roles not found",
  },
  [CODES.ROLES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid roles status transition",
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
  code: GovErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
