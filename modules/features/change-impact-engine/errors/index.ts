export { HttpError } from "./app-error.ts";

export {
  IMPACT_ERROR_CODES,
} from "./error-codes.ts";
export type { ImpactErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export {
  impactError,
} from "./error-factory.ts";
export type { ImpactErrorOptions } from "./error-factory.ts";

export {
  invalidInput,
  missingField,
} from "./validation.errors.ts";

export {
  changeEventNotFound,
  changeEventInvalidStatus,
} from "./change-events.errors.ts";

export {
  assessmentNotFound,
  assessmentInvalidStatus,
  assessmentEventMismatch,
} from "./assessments.errors.ts";

export {
  affectedModuleNotFound,
  affectedModuleInvalidStatus,
  affectedModuleAssessmentMismatch,
} from "./affected-modules.errors.ts";

export {
  actionPlanNotFound,
  actionPlanInvalidStatus,
  actionPlanJiraKeyConflict,
  actionPlanApprovalInProgress,
  actionPlanApprovalTokenMismatch,
  actionPlanAssessmentMismatch,
} from "./action-plans.errors.ts";

export {
  ruleNotFound,
  ruleInvalidStatus,
  ruleApprovalRequired,
} from "./rules.errors.ts";

export {
  workflowTemplateNotFound,
  workflowTemplateInvalidStatus,
  workflowTemplateInactive,
  workflowTemplateInvalidSteps,
} from "./workflows.errors.ts";

export {
  workflowRunNotFound,
  workflowRunInvalidStatus,
  workflowRunTemplateMismatch,
} from "./workflow-runs.errors.ts";

export {
  databaseError,
  constraintViolation,
  transactionFailed,
} from "./database.errors.ts";

export {
  jobNotRegistered,
  jobInvalidPayload,
  jobExecutionFailed,
  jobRetryLimitExceeded,
} from "./job.errors.ts";
