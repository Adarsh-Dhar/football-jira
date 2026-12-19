import { IMPACT_ERROR_CODES } from "./error-codes.ts";
import type { ImpactErrorCode } from "./error-codes.ts";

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
  ImpactErrorCode,
  ErrorCatalogueEntry
> = {
  [IMPACT_ERROR_CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [IMPACT_ERROR_CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [IMPACT_ERROR_CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [IMPACT_ERROR_CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [IMPACT_ERROR_CODES.CHANGE_EVENT_NOT_FOUND]: {
    status: 404,
    message: "Change event not found",
  },
  [IMPACT_ERROR_CODES.CHANGE_EVENT_INVALID_STATUS]: {
    status: 422,
    message: "Invalid change event status transition",
  },

  [IMPACT_ERROR_CODES.ASSESSMENT_NOT_FOUND]: {
    status: 404,
    message: "Impact assessment not found",
  },
  [IMPACT_ERROR_CODES.ASSESSMENT_INVALID_STATUS]: {
    status: 422,
    message: "Invalid impact assessment status transition",
  },
  [IMPACT_ERROR_CODES.ASSESSMENT_EVENT_MISMATCH]: {
    status: 422,
    message: "Assessment does not belong to this change event",
  },

  [IMPACT_ERROR_CODES.AFFECTED_MODULE_NOT_FOUND]: {
    status: 404,
    message: "Affected module record not found",
  },
  [IMPACT_ERROR_CODES.AFFECTED_MODULE_INVALID_STATUS]: {
    status: 422,
    message: "Invalid affected module status transition",
  },
  [IMPACT_ERROR_CODES.AFFECTED_MODULE_ASSESSMENT_MISMATCH]: {
    status: 422,
    message: "Affected module does not belong to this assessment",
  },

  [IMPACT_ERROR_CODES.ACTION_PLAN_NOT_FOUND]: {
    status: 404,
    message: "Action plan not found",
  },
  [IMPACT_ERROR_CODES.ACTION_PLAN_INVALID_STATUS]: {
    status: 422,
    message: "Invalid action plan status transition",
  },
  [IMPACT_ERROR_CODES.ACTION_PLAN_ASSESSMENT_MISMATCH]: {
    status: 422,
    message: "Action plan does not belong to this assessment",
  },
  [IMPACT_ERROR_CODES.ACTION_PLAN_JIRA_KEY_CONFLICT]: {
    status: 409,
    message: "Action plan is already linked to a different Jira issue",
  },
  [IMPACT_ERROR_CODES.ACTION_PLAN_APPROVAL_IN_PROGRESS]: {
    status: 409,
    message: "Another approval is already creating a Jira issue for this action plan",
  },
  [IMPACT_ERROR_CODES.ACTION_PLAN_APPROVAL_TOKEN_MISMATCH]: {
    status: 409,
    message: "Jira approval reservation does not match this request",
  },

  [IMPACT_ERROR_CODES.RULE_NOT_FOUND]: {
    status: 404,
    message: "Impact rule not found",
  },
  [IMPACT_ERROR_CODES.RULE_INVALID_STATUS]: {
    status: 422,
    message: "Invalid rule status transition",
  },
  [IMPACT_ERROR_CODES.RULE_APPROVAL_REQUIRED]: {
    status: 403,
    message: "Rule approval is required for this operation",
  },

  [IMPACT_ERROR_CODES.WORKFLOW_TEMPLATE_NOT_FOUND]: {
    status: 404,
    message: "Workflow template not found",
  },
  [IMPACT_ERROR_CODES.WORKFLOW_TEMPLATE_INVALID_STATUS]: {
    status: 422,
    message: "Invalid workflow template status transition",
  },
  [IMPACT_ERROR_CODES.WORKFLOW_TEMPLATE_INACTIVE]: {
    status: 422,
    message: "Workflow template is not active",
  },
  [IMPACT_ERROR_CODES.WORKFLOW_TEMPLATE_INVALID_STEPS]: {
    status: 422,
    message: "Workflow template steps are invalid",
  },

  [IMPACT_ERROR_CODES.WORKFLOW_RUN_NOT_FOUND]: {
    status: 404,
    message: "Workflow run not found",
  },
  [IMPACT_ERROR_CODES.WORKFLOW_RUN_INVALID_STATUS]: {
    status: 422,
    message: "Invalid workflow run status transition",
  },
  [IMPACT_ERROR_CODES.WORKFLOW_RUN_TEMPLATE_MISMATCH]: {
    status: 422,
    message: "Workflow run does not belong to this template",
  },

  [IMPACT_ERROR_CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [IMPACT_ERROR_CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [IMPACT_ERROR_CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Database transaction failed",
  },

  [IMPACT_ERROR_CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [IMPACT_ERROR_CODES.JOB_INVALID_PAYLOAD]: {
    status: 400,
    message: "Invalid job payload",
  },
  [IMPACT_ERROR_CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [IMPACT_ERROR_CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [IMPACT_ERROR_CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(
  code: ImpactErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
