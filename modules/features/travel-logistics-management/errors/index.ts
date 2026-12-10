export { HttpError } from "./app-error.ts";

export {
  LOGI_ERROR_CODES,
} from "./error-codes.ts";
export type { LogiErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { logiError } from "./error-factory.ts";
export type { LogiErrorOptions } from "./error-factory.ts";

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
  bookingsNotFound,
  bookingsInvalidTransition,
} from "./bookings.errors.ts";
export {
  disruptionsNotFound,
  disruptionsInvalidTransition,
} from "./disruptions.errors.ts";
export {
  equipmentShipmentsNotFound,
  equipmentShipmentsInvalidTransition,
} from "./equipment-shipments.errors.ts";
export {
  itinerariesNotFound,
  itinerariesInvalidTransition,
} from "./itineraries.errors.ts";
export {
  transfersNotFound,
  transfersInvalidTransition,
} from "./transfers.errors.ts";
export {
  travelDocumentsNotFound,
  travelDocumentsInvalidTransition,
} from "./travel-documents.errors.ts";
export {
  travelSafetyPlansNotFound,
  travelSafetyPlansInvalidTransition,
} from "./travel-safety-plans.errors.ts";
export {
  travellerManifestNotFound,
  travellerManifestInvalidTransition,
} from "./traveller-manifest.errors.ts";
export {
  tripsNotFound,
  tripsInvalidTransition,
} from "./trips.errors.ts";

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
