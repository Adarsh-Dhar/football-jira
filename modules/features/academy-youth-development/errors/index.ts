export { HttpError } from "./app-error.ts";

export {
  ACADEMY_ERROR_CODES,
} from "./error-codes.ts";
export type { AcademyErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export {
  academyError,
} from "./error-factory.ts";
export type { AcademyErrorOptions } from "./error-factory.ts";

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
  playerNotFound,
  playerAlreadyExists,
  playerInvalidStatus,
} from "./player.errors.ts";

export {
  guardianNotFound,
  inactiveGuardianRelationship,
  invalidGuardianAssignment,
} from "./guardian.errors.ts";

export {
  consentRequired,
  consentExpired,
  consentWithdrawn,
} from "./consent.errors.ts";

export {
  teamNotFound,
  invalidTeamRoster,
  conflictingTeamAssignment,
} from "./team.errors.ts";

export {
  coachNotFound,
  unverifiedCoachQualification,
  invalidCoachAssignment,
} from "./coach.errors.ts";

export {
  trainingSessionNotFound,
  conflictingTrainingSchedule,
  trainingSessionCancelled,
} from "./training.errors.ts";

export {
  duplicateAttendance,
  invalidAttendanceStatus,
  attendanceRegisterMissing,
} from "./attendance.errors.ts";

export {
  developmentPlanNotFound,
  invalidGoalTransition,
  overdueDevelopmentReview,
} from "./development.errors.ts";

export {
  assessmentNotFound,
  assessmentTemplateUnavailable,
  assessmentMissingAssessor,
} from "./assessment.errors.ts";

export {
  trialNotFound,
  duplicateTrialApplication,
  trialMissingFeedback,
} from "./trial.errors.ts";

export {
  registrationNotFound,
  incompleteRegistration,
  ineligiblePlayer,
  invalidRegistrationRenewal,
} from "./registration.errors.ts";

export {
  contractNotFound,
  contractApprovalMissing,
  contractSignatureFailed,
} from "./contract.errors.ts";

export {
  invalidPathwayTransition,
  pathwayApprovalMissing,
  invalidPathwayStage,
} from "./pathway.errors.ts";

export {
  safeguardingAccessDenied,
  invalidSafeguardingCaseTransition,
} from "./safeguarding.errors.ts";

export {
  documentNotFound,
  invalidDocument,
  documentUploadTooLarge,
  documentVerificationFailed,
  documentExpired,
} from "./document.errors.ts";

export {
  integrationUnavailable,
  integrationRejected,
  integrationTokenFailure,
  webhookValidationFailed,
} from "./integration.errors.ts";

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
