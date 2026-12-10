export { HttpError } from "./app-error.ts";

export {
  AIOPS_ERROR_CODES,
} from "./error-codes.ts";
export type { AiopsErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { aiopsError } from "./error-factory.ts";
export type { AiopsErrorOptions } from "./error-factory.ts";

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
  agentsNotFound,
  agentsInvalidTransition,
} from "./agents.errors.ts";
export {
  briefingsNotFound,
  briefingsInvalidTransition,
} from "./briefings.errors.ts";
export {
  queriesNotFound,
  queriesInvalidTransition,
} from "./queries.errors.ts";
export {
  suggestionsNotFound,
  suggestionsInvalidTransition,
} from "./suggestions.errors.ts";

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
