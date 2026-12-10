export { HttpError } from "./app-error.ts";

export {
  CEVENT_ERROR_CODES,
} from "./error-codes.ts";
export type { CeventErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { ceventError } from "./error-factory.ts";
export type { CeventErrorOptions } from "./error-factory.ts";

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
  appearancesNotFound,
  appearancesInvalidTransition,
} from "./appearances.errors.ts";
export {
  eventReportsNotFound,
  eventReportsInvalidTransition,
} from "./event-reports.errors.ts";
export {
  eventsNotFound,
  eventsInvalidTransition,
} from "./events.errors.ts";
export {
  expenditureNotFound,
} from "./expenditure.errors.ts";
export {
  guestsNotFound,
  guestsInvalidTransition,
} from "./guests.errors.ts";
export {
  hospitalityPackagesNotFound,
  hospitalityPackagesInvalidTransition,
} from "./hospitality-packages.errors.ts";
export {
  partnersNotFound,
  partnersInvalidTransition,
} from "./partners.errors.ts";
export {
  registrationsNotFound,
  registrationsInvalidTransition,
} from "./registrations.errors.ts";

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
