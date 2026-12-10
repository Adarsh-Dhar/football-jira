export { HttpError } from "./app-error.ts";

export {
  MEDIA_ERROR_CODES,
} from "./error-codes.ts";
export type { MediaErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { mediaError } from "./error-factory.ts";
export type { MediaErrorOptions } from "./error-factory.ts";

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
  accreditationsNotFound,
  accreditationsInvalidTransition,
} from "./accreditations.errors.ts";
export {
  mediaRequestsNotFound,
  mediaRequestsInvalidTransition,
} from "./media-requests.errors.ts";
export {
  pressConferencesNotFound,
  pressConferencesInvalidTransition,
} from "./press-conferences.errors.ts";
export {
  statementsNotFound,
  statementsInvalidTransition,
} from "./statements.errors.ts";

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
