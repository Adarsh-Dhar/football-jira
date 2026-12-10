export { HttpError } from "./app-error.ts";

export {
  COMP_ERROR_CODES,
} from "./error-codes.ts";
export type { CompErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { compError } from "./error-factory.ts";
export type { CompErrorOptions } from "./error-factory.ts";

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
  adminReportsNotFound,
  adminReportsInvalidTransition,
} from "./admin-reports.errors.ts";
export {
  appealDeadlinesNotFound,
  appealDeadlinesInvalidTransition,
} from "./appeal-deadlines.errors.ts";
export {
  competitionRegistrationsNotFound,
  competitionRegistrationsInvalidTransition,
} from "./competition-registrations.errors.ts";
export {
  competitionRulesNotFound,
  competitionRulesInvalidTransition,
} from "./competition-rules.errors.ts";
export {
  correspondenceNotFound,
} from "./correspondence.errors.ts";
export {
  deadlinesNotFound,
  deadlinesInvalidTransition,
} from "./deadlines.errors.ts";
export {
  disciplinaryNoticesNotFound,
  disciplinaryNoticesInvalidTransition,
} from "./disciplinary-notices.errors.ts";
export {
  eligibilityChecksNotFound,
  eligibilityChecksInvalidTransition,
} from "./eligibility-checks.errors.ts";
export {
  matchDocumentsNotFound,
  matchDocumentsInvalidTransition,
} from "./match-documents.errors.ts";
export {
  matchOfficialsNotFound,
} from "./match-officials.errors.ts";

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
