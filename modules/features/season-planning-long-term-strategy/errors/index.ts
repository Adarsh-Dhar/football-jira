export { HttpError } from "./app-error.ts";

export {
  SEASON_ERROR_CODES,
} from "./error-codes.ts";
export type { SeasonErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { seasonError } from "./error-factory.ts";
export type { SeasonErrorOptions } from "./error-factory.ts";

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
  budgetPlansNotFound,
  budgetPlansInvalidTransition,
} from "./budget-plans.errors.ts";
export {
  calendarEntriesNotFound,
  calendarEntriesInvalidTransition,
} from "./calendar-entries.errors.ts";
export {
  initiativesNotFound,
  initiativesInvalidTransition,
} from "./initiatives.errors.ts";
export {
  objectivesNotFound,
  objectivesInvalidTransition,
} from "./objectives.errors.ts";
export {
  reviewsNotFound,
  reviewsInvalidTransition,
} from "./reviews.errors.ts";
export {
  seasonsNotFound,
  seasonsInvalidTransition,
} from "./seasons.errors.ts";
export {
  squadPlansNotFound,
  squadPlansInvalidTransition,
} from "./squad-plans.errors.ts";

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
