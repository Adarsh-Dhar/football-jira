export { HttpError } from "./app-error.ts";

export {
  AUTOM_ERROR_CODES,
} from "./error-codes.ts";
export type { AutomErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { automError } from "./error-factory.ts";
export type { AutomErrorOptions } from "./error-factory.ts";

export {
  invalidInput,
  missingField,
} from "./validation.errors.ts";

export {
  authenticationRequired,
  invalidToken,
  expiredSession,
} from "./authentication.errors.ts";

export {
  accessDenied,
  restrictedResourceAccess,
} from "./authorization.errors.ts";

export {
  automationRulesNotFound,
  automationRulesInvalidTransition,
} from "./automation-rules.errors.ts";
export {
  proposedActionsNotFound,
  proposedActionsInvalidTransition,
} from "./proposed-actions.errors.ts";
export {
  workflowRunsNotFound,
  workflowRunsInvalidTransition,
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
