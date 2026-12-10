export { HttpError } from "./app-error.ts";

export {
  COMMS_ERROR_CODES,
} from "./error-codes.ts";
export type { CommsErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { commsError } from "./error-factory.ts";
export type { CommsErrorOptions } from "./error-factory.ts";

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
  acknowledgementsNotFound,
  acknowledgementsInvalidTransition,
} from "./acknowledgements.errors.ts";
export {
  actionItemsNotFound,
  actionItemsInvalidTransition,
} from "./action-items.errors.ts";
export {
  announcementsNotFound,
  announcementsInvalidTransition,
} from "./announcements.errors.ts";
export {
  escalationsNotFound,
  escalationsInvalidTransition,
} from "./escalations.errors.ts";
export {
  meetingsNotFound,
  meetingsInvalidTransition,
} from "./meetings.errors.ts";
export {
  messageThreadsNotFound,
  messageThreadsInvalidTransition,
} from "./message-threads.errors.ts";
export {
  sharedDocumentsNotFound,
  sharedDocumentsInvalidTransition,
} from "./shared-documents.errors.ts";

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
