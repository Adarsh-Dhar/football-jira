export { HttpError } from "./app-error.ts";

export {
  PERF_ERROR_CODES,
} from "./error-codes.ts";
export type { PerfErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { perfError } from "./error-factory.ts";
export type { PerfErrorOptions } from "./error-factory.ts";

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
  gpsImportNotFound,
  gpsImportInvalidTransition,
  csvColumnProfileNotFound,
} from "./gps-import.errors.ts";

export {
  trainingLoadNotFound,
} from "./training-load.errors.ts";

export {
  workloadAlertNotFound,
  workloadAlertInvalidTransition,
} from "./workload-alert.errors.ts";

export {
  fitnessTestNotFound,
  fitnessTestInvalidTransition,
} from "./fitness-test.errors.ts";

export {
  fitnessResultNotFound,
  fitnessResultTestNotFound,
} from "./fitness-result.errors.ts";

export {
  programmeNotFound,
  programmeInvalidTransition,
} from "./programme.errors.ts";

export {
  objectiveNotFound,
  objectiveInvalidTransition,
} from "./objective.errors.ts";

export {
  reviewMeetingNotFound,
  reviewMeetingInvalidTransition,
} from "./review-meeting.errors.ts";

export {
  recoveryActivityNotFound,
  recoveryActivityInvalidTransition,
} from "./recovery-activity.errors.ts";

export {
  matchSummaryNotFound,
} from "./match-summary.errors.ts";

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
