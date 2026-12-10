export { HttpError } from "./app-error.ts";

export {
  MKTG_ERROR_CODES,
} from "./error-codes.ts";
export type { MktgErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { mktgError } from "./error-factory.ts";
export type { MktgErrorOptions } from "./error-factory.ts";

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
  approvalsNotFound,
  approvalsInvalidTransition,
} from "./approvals.errors.ts";
export {
  calendarEntriesNotFound,
  calendarEntriesInvalidTransition,
} from "./calendar-entries.errors.ts";
export {
  campaignsNotFound,
  campaignsInvalidTransition,
} from "./campaigns.errors.ts";
export {
  contentItemsNotFound,
  contentItemsInvalidTransition,
} from "./content-items.errors.ts";
export {
  crisisCasesNotFound,
  crisisCasesInvalidTransition,
} from "./crisis-cases.errors.ts";
export {
  interviewsNotFound,
  interviewsInvalidTransition,
} from "./interviews.errors.ts";
export {
  performanceReportsNotFound,
  performanceReportsInvalidTransition,
} from "./performance-reports.errors.ts";
export {
  productionRequestsNotFound,
  productionRequestsInvalidTransition,
} from "./production-requests.errors.ts";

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
