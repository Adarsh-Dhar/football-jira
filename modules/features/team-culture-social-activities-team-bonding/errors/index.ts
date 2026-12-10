export { HttpError } from "./app-error.ts";

export {
  CULTURE_ERROR_CODES,
} from "./error-codes.ts";
export type { CultureErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { cultureError } from "./error-factory.ts";
export type { CultureErrorOptions } from "./error-factory.ts";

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
  birthdaysNotFound,
} from "./birthdays.errors.ts";
export {
  celebrationsNotFound,
  celebrationsInvalidTransition,
} from "./celebrations.errors.ts";
export {
  dietaryRequirementsNotFound,
} from "./dietary-requirements.errors.ts";
export {
  dinnerPlansNotFound,
  dinnerPlansInvalidTransition,
} from "./dinner-plans.errors.ts";
export {
  eventsNotFound,
  eventsInvalidTransition,
} from "./events.errors.ts";
export {
  expensesNotFound,
} from "./expenses.errors.ts";
export {
  feedbackNotFound,
} from "./feedback.errors.ts";
export {
  recognitionsNotFound,
} from "./recognitions.errors.ts";
export {
  rsvpsNotFound,
  rsvpsInvalidTransition,
} from "./rsvps.errors.ts";
export {
  socialBudgetsNotFound,
} from "./social-budgets.errors.ts";
export {
  traditionsNotFound,
} from "./traditions.errors.ts";
export {
  transportNotFound,
} from "./transport.errors.ts";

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
