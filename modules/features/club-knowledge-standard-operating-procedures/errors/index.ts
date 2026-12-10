export { HttpError } from "./app-error.ts";

export {
  SOP_ERROR_CODES,
} from "./error-codes.ts";
export type { SopErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { sopError } from "./error-factory.ts";
export type { SopErrorOptions } from "./error-factory.ts";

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
} from "./acknowledgements.errors.ts";
export {
  checklistsNotFound,
  checklistsInvalidTransition,
} from "./checklists.errors.ts";
export {
  documentVersionsNotFound,
} from "./document-versions.errors.ts";
export {
  documentsNotFound,
  documentsInvalidTransition,
} from "./documents.errors.ts";
export {
  proceduresNotFound,
  proceduresInvalidTransition,
} from "./procedures.errors.ts";
export {
  templatesNotFound,
  templatesInvalidTransition,
} from "./templates.errors.ts";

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
