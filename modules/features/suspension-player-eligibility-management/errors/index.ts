export { HttpError } from "./app-error.ts";

export {
  ELIG_ERROR_CODES,
} from "./error-codes.ts";
export type { EligErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { eligError } from "./error-factory.ts";
export type { EligErrorOptions } from "./error-factory.ts";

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
  cardEventNotFound,
} from "./card-event.errors.ts";

export {
  thresholdRuleNotFound,
  thresholdRuleInvalidTransition,
  thresholdRuleVersionConflict,
} from "./threshold-rule.errors.ts";

export {
  suspensionNotFound,
  suspensionInvalidTransition,
  suspensionRuleNotFound,
} from "./suspension.errors.ts";

export {
  suspensionMatchNotFound,
  suspensionMatchAlreadyServed,
} from "./suspension-match.errors.ts";

export {
  appealNotFound,
  appealInvalidTransition,
  appealDeadlinePassed,
  appealDuplicate,
} from "./appeal.errors.ts";

export {
  eligibilityCheckNotFound,
  eligibilityCheckInvalidTransition,
} from "./eligibility-check.errors.ts";

export {
  internalRestrictionNotFound,
  internalRestrictionInvalidTransition,
} from "./internal-restriction.errors.ts";

export {
  squadAlertNotFound,
  squadAlertInvalidTransition,
  squadAlertDuplicate,
} from "./squad-alert.errors.ts";

export {
  reportNotFound,
  reportInvalidTransition,
} from "./report.errors.ts";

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
