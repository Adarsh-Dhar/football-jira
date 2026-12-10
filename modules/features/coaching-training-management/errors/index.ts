export { HttpError } from "./app-error.ts";

export {
  COACH_ERROR_CODES,
} from "./error-codes.ts";
export type { CoachErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { coachError } from "./error-factory.ts";
export type { CoachErrorOptions } from "./error-factory.ts";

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
  sessionNotFound,
  sessionInvalidStatus,
} from "./session.errors.ts";

export {
  sessionPlanNotFound,
  sessionPlanInvalidStatus,
  sessionPlanSessionNotFound,
} from "./session-plan.errors.ts";

export {
  drillNotFound,
  drillInvalidStatus,
} from "./drill.errors.ts";

export {
  attendanceNotFound,
  attendanceSessionNotFound,
  attendanceDuplicate,
  attendanceSessionCancelled,
} from "./attendance.errors.ts";

export {
  trainingGroupNotFound,
  trainingGroupInvalidStatus,
} from "./training-group.errors.ts";

export {
  coachAssignmentNotFound,
  coachAssignmentInvalidStatus,
  coachAssignmentSessionNotFound,
} from "./coach-assignment.errors.ts";

export {
  developmentObjectiveNotFound,
  developmentObjectiveInvalidStatus,
  developmentObjectiveInvalidDate,
} from "./development-objective.errors.ts";

export {
  trainingProgrammeNotFound,
  trainingProgrammeInvalidStatus,
  trainingProgrammeInvalidDates,
} from "./training-programme.errors.ts";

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
