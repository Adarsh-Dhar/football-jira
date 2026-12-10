export { HttpError } from "./app-error.ts";

export {
  ETHICS_ERROR_CODES,
} from "./error-codes.ts";
export type { EthicsErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { ethicsError } from "./error-factory.ts";
export type { EthicsErrorOptions } from "./error-factory.ts";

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
  auditActionsNotFound,
  auditActionsInvalidTransition,
} from "./audit-actions.errors.ts";
export {
  auditsNotFound,
  auditsInvalidTransition,
} from "./audits.errors.ts";
export {
  declarationsNotFound,
  declarationsInvalidTransition,
} from "./declarations.errors.ts";
export {
  giftsHospitalityNotFound,
  giftsHospitalityInvalidTransition,
} from "./gifts-hospitality.errors.ts";
export {
  integrityReportsNotFound,
  integrityReportsInvalidTransition,
} from "./integrity-reports.errors.ts";
export {
  investigationsNotFound,
  investigationsInvalidTransition,
} from "./investigations.errors.ts";
export {
  policiesNotFound,
  policiesInvalidTransition,
} from "./policies.errors.ts";
export {
  safeguardingCasesNotFound,
  safeguardingCasesInvalidTransition,
} from "./safeguarding-cases.errors.ts";
export {
  trainingCompletionsNotFound,
} from "./training-completions.errors.ts";
export {
  trainingCoursesNotFound,
  trainingCoursesInvalidTransition,
} from "./training-courses.errors.ts";
export {
  whistleblowingReportsNotFound,
  whistleblowingReportsInvalidTransition,
} from "./whistleblowing-reports.errors.ts";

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
