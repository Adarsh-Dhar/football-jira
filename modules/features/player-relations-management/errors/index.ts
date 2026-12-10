export { HttpError } from "./app-error.ts";

export {
  REL_ERROR_CODES,
} from "./error-codes.ts";
export type { RelErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { relError } from "./error-factory.ts";
export type { RelErrorOptions } from "./error-factory.ts";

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
  agentCommunicationsNotFound,
} from "./agent-communications.errors.ts";
export {
  concernsRequestsNotFound,
  concernsRequestsInvalidTransition,
} from "./concerns-requests.errors.ts";
export {
  contractDiscussionsNotFound,
  contractDiscussionsInvalidTransition,
} from "./contract-discussions.errors.ts";
export {
  developmentObjectivesNotFound,
  developmentObjectivesInvalidTransition,
} from "./development-objectives.errors.ts";
export {
  exitInterviewsNotFound,
  exitInterviewsInvalidTransition,
} from "./exit-interviews.errors.ts";
export {
  feedbackSessionsNotFound,
  feedbackSessionsInvalidTransition,
} from "./feedback-sessions.errors.ts";
export {
  grievancesNotFound,
  grievancesInvalidTransition,
} from "./grievances.errors.ts";
export {
  leadershipGroupNotFound,
  leadershipGroupInvalidTransition,
} from "./leadership-group.errors.ts";
export {
  meetingsNotFound,
  meetingsInvalidTransition,
} from "./meetings.errors.ts";
export {
  mentoringNotFound,
  mentoringInvalidTransition,
} from "./mentoring.errors.ts";
export {
  recognitionsNotFound,
} from "./recognitions.errors.ts";
export {
  surveyResponsesNotFound,
} from "./survey-responses.errors.ts";
export {
  surveysNotFound,
  surveysInvalidTransition,
} from "./surveys.errors.ts";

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
