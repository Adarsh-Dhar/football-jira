export { HttpError } from "./app-error.ts";

export {
  FIXTURE_ERROR_CODES,
} from "./error-codes.ts";
export type { FixtureErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { fixtureError } from "./error-factory.ts";
export type { FixtureErrorOptions } from "./error-factory.ts";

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
  competitionNotFound,
  competitionInvalidStatus,
} from "./competition.errors.ts";

export {
  fixtureNotFound,
  fixtureInvalidStatus,
  fixtureScheduleConflict,
} from "./fixture.errors.ts";

export {
  matchweekNotFound,
  matchweekInvalidTransition,
  matchweekInvalidDates,
} from "./matchweek.errors.ts";

export {
  matchweekTaskNotFound,
  matchweekTaskInvalidStatus,
} from "./matchweek-task.errors.ts";

export {
  kickoffChangeNotFound,
  kickoffChangeInvalidTransition,
  kickoffChangeFixtureNotEditable,
} from "./kickoff-change.errors.ts";

export {
  matchdaySquadNotFound,
  matchdaySquadInvalidTransition,
  matchdaySquadFixtureNotSelectable,
  matchdaySquadPlayerIneligible,
} from "./matchday-squad.errors.ts";

export {
  matchReportNotFound,
  matchReportInvalidTransition,
  matchReportFixtureNotReady,
} from "./match-report.errors.ts";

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
