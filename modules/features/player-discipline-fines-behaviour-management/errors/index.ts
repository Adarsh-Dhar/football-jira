export { HttpError } from "./app-error.ts";

export {
  DISC_ERROR_CODES,
} from "./error-codes.ts";
export type { DiscErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { discError } from "./error-factory.ts";
export type { DiscErrorOptions } from "./error-factory.ts";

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
  appealsNotFound,
  appealsInvalidTransition,
} from "./appeals.errors.ts";
export {
  categoriesNotFound,
  categoriesInvalidTransition,
} from "./categories.errors.ts";
export {
  exemptionsNotFound,
  exemptionsInvalidTransition,
} from "./exemptions.errors.ts";
export {
  fineFundEntriesNotFound,
} from "./fine-fund-entries.errors.ts";
export {
  incidentsNotFound,
  incidentsInvalidTransition,
} from "./incidents.errors.ts";
export {
  policiesNotFound,
  policiesInvalidTransition,
} from "./policies.errors.ts";
export {
  reportsNotFound,
  reportsInvalidTransition,
} from "./reports.errors.ts";
export {
  sanctionNotificationsNotFound,
} from "./sanction-notifications.errors.ts";
export {
  sanctionsNotFound,
  sanctionsInvalidTransition,
} from "./sanctions.errors.ts";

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
