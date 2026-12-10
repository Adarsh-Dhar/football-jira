export { HttpError } from "./app-error.ts";

export {
  HR_ERROR_CODES,
} from "./error-codes.ts";
export type { HrErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { hrError } from "./error-factory.ts";
export type { HrErrorOptions } from "./error-factory.ts";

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
  contractsNotFound,
  contractsInvalidTransition,
} from "./contracts.errors.ts";
export {
  departmentTransfersNotFound,
  departmentTransfersInvalidTransition,
} from "./department-transfers.errors.ts";
export {
  disciplinaryCasesNotFound,
  disciplinaryCasesInvalidTransition,
} from "./disciplinary-cases.errors.ts";
export {
  documentsNotFound,
} from "./documents.errors.ts";
export {
  feedbackNotFound,
} from "./feedback.errors.ts";
export {
  grievancesNotFound,
  grievancesInvalidTransition,
} from "./grievances.errors.ts";
export {
  leaveRequestsNotFound,
  leaveRequestsInvalidTransition,
} from "./leave-requests.errors.ts";
export {
  offboardingTasksNotFound,
  offboardingTasksInvalidTransition,
} from "./offboarding-tasks.errors.ts";
export {
  onboardingTasksNotFound,
  onboardingTasksInvalidTransition,
} from "./onboarding-tasks.errors.ts";
export {
  performanceReviewsNotFound,
  performanceReviewsInvalidTransition,
} from "./performance-reviews.errors.ts";
export {
  shiftsNotFound,
} from "./shifts.errors.ts";
export {
  staffNotFound,
  staffInvalidTransition,
} from "./staff.errors.ts";
export {
  trainingRecordsNotFound,
} from "./training-records.errors.ts";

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
