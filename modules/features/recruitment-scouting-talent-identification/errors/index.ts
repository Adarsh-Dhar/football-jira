export { HttpError } from "./app-error.ts";

export {
  RECRUIT_ERROR_CODES,
} from "./error-codes.ts";
export type { RecruitErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { recruitError } from "./error-factory.ts";
export type { RecruitErrorOptions } from "./error-factory.ts";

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
  approvalsNotFound,
  approvalsInvalidTransition,
} from "./approvals.errors.ts";
export {
  dueDiligenceNotFound,
  dueDiligenceInvalidTransition,
} from "./due-diligence.errors.ts";
export {
  medicalRequestsNotFound,
  medicalRequestsInvalidTransition,
} from "./medical-requests.errors.ts";
export {
  meetingsNotFound,
  meetingsInvalidTransition,
} from "./meetings.errors.ts";
export {
  reportsNotFound,
  reportsInvalidTransition,
} from "./reports.errors.ts";
export {
  scoutingAssignmentsNotFound,
  scoutingAssignmentsInvalidTransition,
} from "./scouting-assignments.errors.ts";
export {
  scoutingReportsNotFound,
  scoutingReportsInvalidTransition,
} from "./scouting-reports.errors.ts";
export {
  shortlistsNotFound,
  shortlistsInvalidTransition,
  shortlistsClosed,
  shortlistTargetNotFound,
} from "./shortlists.errors.ts";
export {
  targetsNotFound,
  targetsInvalidTransition,
} from "./targets.errors.ts";
export {
  trialsNotFound,
  trialsInvalidTransition,
} from "./trials.errors.ts";
export {
  scoutVideosNotFound,
  scoutObservationsNotFound,
  externalPlayersNotFound,
  externalPlayersProviderUnavailable,
} from "./scout-videos.errors.ts";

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
