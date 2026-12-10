export { HttpError } from "./app-error.ts";

export {
  MEDP_ERROR_CODES,
} from "./error-codes.ts";
export type { MedpErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { medpError } from "./error-factory.ts";
export type { MedpErrorOptions } from "./error-factory.ts";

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
  appointmentNotFound,
  appointmentInvalidTransition,
} from "./appointment.errors.ts";

export {
  staffRosterNotFound,
} from "./staff-roster.errors.ts";

export {
  availabilityFeedNotFound,
  availabilityFeedInvalidTransition,
} from "./availability-feed.errors.ts";

export {
  clearanceRequestNotFound,
  clearanceRequestInvalidTransition,
} from "./clearance-request.errors.ts";

export {
  screeningScheduleNotFound,
  screeningScheduleInvalidTransition,
} from "./screening-schedule.errors.ts";

export {
  matchdayCoverNotFound,
  matchdayCoverInvalidTransition,
  matchdayCoverStaffRequired,
} from "./matchday-cover.errors.ts";

export {
  treatmentRoomNotFound,
  treatmentRoomInvalidTransition,
  treatmentRoomInvalidWindow,
  treatmentRoomOverlap,
} from "./treatment-room.errors.ts";

export {
  supplyNotFound,
  supplyInvalidQuantity,
} from "./supply.errors.ts";

export {
  systemLinkNotFound,
  systemLinkInvalidTransition,
  systemLinkDuplicate,
} from "./system-link.errors.ts";

export {
  coordinationTaskNotFound,
  coordinationTaskInvalidTransition,
} from "./coordination-task.errors.ts";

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
