export { HttpError } from "./app-error.ts";

export {
  FAC_ERROR_CODES,
} from "./error-codes.ts";
export type { FacErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { facError } from "./error-factory.ts";
export type { FacErrorOptions } from "./error-factory.ts";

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
  assetsNotFound,
  assetsInvalidTransition,
} from "./assets.errors.ts";
export {
  bookingsNotFound,
  bookingsInvalidTransition,
} from "./bookings.errors.ts";
export {
  cleaningSchedulesNotFound,
  cleaningSchedulesInvalidTransition,
} from "./cleaning-schedules.errors.ts";
export {
  contractorsNotFound,
  contractorsInvalidTransition,
} from "./contractors.errors.ts";
export {
  facilitiesNotFound,
  facilitiesInvalidTransition,
} from "./facilities.errors.ts";
export {
  incidentsNotFound,
  incidentsInvalidTransition,
} from "./incidents.errors.ts";
export {
  inspectionsNotFound,
  inspectionsInvalidTransition,
} from "./inspections.errors.ts";
export {
  maintenanceSchedulesNotFound,
  maintenanceSchedulesInvalidTransition,
} from "./maintenance-schedules.errors.ts";
export {
  repairRequestsNotFound,
  repairRequestsInvalidTransition,
} from "./repair-requests.errors.ts";
export {
  vehiclesNotFound,
  vehiclesInvalidTransition,
} from "./vehicles.errors.ts";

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
