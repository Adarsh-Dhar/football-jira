export { HttpError } from "./app-error.ts";

export {
  ACCOM_ERROR_CODES,
} from "./error-codes.ts";
export type { AccomErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { accomError } from "./error-factory.ts";
export type { AccomErrorOptions } from "./error-factory.ts";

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
  accommodationsNotFound,
  accommodationsInvalidTransition,
} from "./accommodations.errors.ts";
export {
  familyTravelNotFound,
  familyTravelInvalidTransition,
} from "./family-travel.errors.ts";
export {
  housingSupportNotFound,
  housingSupportInvalidTransition,
} from "./housing-support.errors.ts";
export {
  relocationCasesNotFound,
  relocationCasesInvalidTransition,
} from "./relocation-cases.errors.ts";
export {
  relocationTasksNotFound,
  relocationTasksInvalidTransition,
} from "./relocation-tasks.errors.ts";
export {
  reservationsNotFound,
  reservationsInvalidTransition,
} from "./reservations.errors.ts";
export {
  roomAllocationsNotFound,
} from "./room-allocations.errors.ts";
export {
  visaApplicationsNotFound,
  visaApplicationsInvalidTransition,
} from "./visa-applications.errors.ts";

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
