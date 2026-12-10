export { HttpError } from "./app-error.ts";

export {
  WELF_ERROR_CODES,
} from "./error-codes.ts";
export type { WelfErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { welfError } from "./error-factory.ts";
export type { WelfErrorOptions } from "./error-factory.ts";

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
  careerDevelopmentNotFound,
  careerDevelopmentInvalidTransition,
} from "./career-development.errors.ts";
export {
  checkInsNotFound,
  checkInsInvalidTransition,
} from "./check-ins.errors.ts";
export {
  counsellingAppointmentsNotFound,
  counsellingAppointmentsInvalidTransition,
} from "./counselling-appointments.errors.ts";
export {
  familySupportNotFound,
  familySupportInvalidTransition,
} from "./family-support.errors.ts";
export {
  financialEducationNotFound,
} from "./financial-education.errors.ts";
export {
  grievancesNotFound,
  grievancesInvalidTransition,
} from "./grievances.errors.ts";
export {
  languageSupportNotFound,
  languageSupportInvalidTransition,
} from "./language-support.errors.ts";
export {
  profilesNotFound,
  profilesInvalidTransition,
} from "./profiles.errors.ts";
export {
  relocationAssistanceNotFound,
  relocationAssistanceInvalidTransition,
} from "./relocation-assistance.errors.ts";
export {
  retirementTransitionNotFound,
  retirementTransitionInvalidTransition,
} from "./retirement-transition.errors.ts";
export {
  supportRequestsNotFound,
  supportRequestsInvalidTransition,
} from "./support-requests.errors.ts";
export {
  workloadConcernsNotFound,
  workloadConcernsInvalidTransition,
} from "./workload-concerns.errors.ts";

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
