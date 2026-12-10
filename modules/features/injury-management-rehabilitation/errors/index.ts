export { HttpError } from "./app-error.ts";

export {
  INJURY_ERROR_CODES,
} from "./error-codes.ts";
export type { InjuryErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { injuryError } from "./error-factory.ts";
export type { InjuryErrorOptions } from "./error-factory.ts";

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
  injuryNotFound,
  injuryInvalidTransition,
} from "./injury.errors.ts";

export {
  assessmentNotFound,
  assessmentInvalidTransition,
  assessmentInjuryNotFound,
} from "./assessment.errors.ts";

export {
  treatmentPlanNotFound,
  treatmentPlanInvalidTransition,
  treatmentPlanInjuryNotFound,
} from "./treatment-plan.errors.ts";

export {
  rehabPlanNotFound,
  rehabPlanInvalidTransition,
  rehabPlanInjuryNotFound,
} from "./rehab-plan.errors.ts";

export {
  rehabSessionNotFound,
  rehabSessionInvalidTransition,
  rehabSessionPlanNotFound,
} from "./rehab-session.errors.ts";

export {
  milestoneNotFound,
  milestoneInvalidTransition,
  milestoneInjuryNotFound,
} from "./milestone.errors.ts";

export {
  trainingRestrictionNotFound,
  trainingRestrictionInvalidTransition,
} from "./training-restriction.errors.ts";

export {
  availabilityNotFound,
  availabilityInvalidStatus,
  availabilityInvalidTransition,
} from "./availability.errors.ts";

export {
  returnToTrainingNotFound,
  returnToTrainingInvalidTransition,
  returnToTrainingInjuryNotFound,
} from "./return-to-training.errors.ts";

export {
  clearanceNotFound,
  clearanceInvalidTransition,
  clearanceInjuryNotFound,
  clearanceApprovalRequired,
  clearanceDuplicate,
} from "./clearance.errors.ts";

export {
  staffAssignmentNotFound,
  staffAssignmentInvalidTransition,
  staffAssignmentInjuryNotFound,
} from "./staff-assignment.errors.ts";

export {
  reportNotFound,
  reportInvalidTransition,
  reportInvalidPeriod,
} from "./report.errors.ts";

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
