export { HttpError } from "./app-error.ts";

export {
  MDAY_ERROR_CODES,
} from "./error-codes.ts";
export type { MdayErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { mdayError } from "./error-factory.ts";
export type { MdayErrorOptions } from "./error-factory.ts";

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
  checklistItemsNotFound,
  checklistItemsInvalidTransition,
} from "./checklist-items.errors.ts";
export {
  emergencyProceduresNotFound,
  emergencyProceduresInvalidTransition,
} from "./emergency-procedures.errors.ts";
export {
  incidentsNotFound,
  incidentsInvalidTransition,
} from "./incidents.errors.ts";
export {
  matchdayPlansNotFound,
  matchdayPlansInvalidTransition,
} from "./matchday-plans.errors.ts";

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
