export { HttpError } from "./app-error.ts";

export {
  SQUAD_ERROR_CODES,
} from "./error-codes.ts";
export type { SquadErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { squadError } from "./error-factory.ts";
export type { SquadErrorOptions } from "./error-factory.ts";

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
  playerInvalidStatus,
  playerSquadNumberConflict,
} from "./player.errors.ts";

export {
  squadNotFound,
  squadInvalidStatus,
  squadDuplicate,
} from "./squad.errors.ts";

export {
  membershipNotFound,
  membershipInvalidStatus,
  membershipAlreadyActive,
  membershipSquadNotActive,
  membershipPlayerNotActive,
} from "./membership.errors.ts";

export {
  availabilityNotFound,
  availabilityInvalidStatus,
  availabilitySuperseded,
  availabilityPlayerNotFound,
} from "./availability.errors.ts";

export {
  selectionNotFound,
  selectionInvalidStatus,
  selectionDuplicate,
  selectionPlayerUnavailable,
  selectionPlayerNotFound,
} from "./selection.errors.ts";

export {
  onboardingTaskNotFound,
  onboardingTaskInvalidStatus,
  onboardingTaskPlayerNotFound,
} from "./onboarding-task.errors.ts";

export {
  calendarNotFound,
  calendarInvalidRange,
  calendarPlayerNotFound,
} from "./calendar.errors.ts";

export {
  emergencyContactNotFound,
  emergencyContactPlayerNotFound,
} from "./emergency-contact.errors.ts";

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
