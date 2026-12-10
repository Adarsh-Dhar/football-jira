export { HttpError } from "./app-error.ts";

export {
  SEC_ERROR_CODES,
} from "./error-codes.ts";
export type { SecErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { secError } from "./error-factory.ts";
export type { SecErrorOptions } from "./error-factory.ts";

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
  accessPassesNotFound,
  accessPassesInvalidTransition,
} from "./access-passes.errors.ts";
export {
  incidentsNotFound,
  incidentsInvalidTransition,
} from "./incidents.errors.ts";
export {
  inspectionsNotFound,
  inspectionsInvalidTransition,
} from "./inspections.errors.ts";
export {
  proceduresNotFound,
  proceduresInvalidTransition,
} from "./procedures.errors.ts";
export {
  risksNotFound,
  risksInvalidTransition,
} from "./risks.errors.ts";
export {
  securityPlansNotFound,
  securityPlansInvalidTransition,
} from "./security-plans.errors.ts";
export {
  visitorsNotFound,
  visitorsInvalidTransition,
} from "./visitors.errors.ts";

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
