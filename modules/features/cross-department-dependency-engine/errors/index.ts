export { HttpError } from "./app-error.ts";

export {
  DEPENDENCY_ENGINE_ERROR_CODES,
} from "./error-codes.ts";
export type { DependencyEngineErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export {
  dependencyEngineError,
} from "./error-factory.ts";
export type { DependencyEngineErrorOptions } from "./error-factory.ts";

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
  eventTypeNotFound,
  eventTypeInUse,
  eventTypeInvalidStatus,
} from "./event-type.errors.ts";

export {
  dependencyRuleNotFound,
  dependencyRuleInvalidTransition,
  dependencyRuleUnknownEventType,
} from "./dependency-rule.errors.ts";

export {
  dependencyNotFound,
  dependencyInvalidTransition,
  dependencySelfReference,
} from "./dependency.errors.ts";

export {
  occurrenceNotFound,
  occurrenceInvalidTransition,
  occurrenceUnknownEventType,
} from "./occurrence.errors.ts";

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
