export { HttpError } from "./app-error.ts";

export {
  PPR_ERROR_CODES,
} from "./error-codes.ts";
export type { PprErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { pprError } from "./error-factory.ts";
export type { PprErrorOptions } from "./error-factory.ts";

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
  assetLibraryNotFound,
  assetLibraryInvalidTransition,
} from "./asset-library.errors.ts";
export {
  brandPartnershipsNotFound,
  brandPartnershipsInvalidTransition,
} from "./brand-partnerships.errors.ts";
export {
  brandProfilesNotFound,
  brandProfilesInvalidTransition,
} from "./brand-profiles.errors.ts";
export {
  briefingsNotFound,
} from "./briefings.errors.ts";
export {
  contentCalendarNotFound,
  contentCalendarInvalidTransition,
} from "./content-calendar.errors.ts";
export {
  imageRightsConsentsNotFound,
  imageRightsConsentsInvalidTransition,
} from "./image-rights-consents.errors.ts";
export {
  mediaAppearancesNotFound,
  mediaAppearancesInvalidTransition,
} from "./media-appearances.errors.ts";
export {
  mediaRequestsNotFound,
  mediaRequestsInvalidTransition,
} from "./media-requests.errors.ts";
export {
  mediaTrainingNotFound,
} from "./media-training.errors.ts";
export {
  reputationIncidentsNotFound,
  reputationIncidentsInvalidTransition,
} from "./reputation-incidents.errors.ts";
export {
  sponsorObligationsNotFound,
  sponsorObligationsInvalidTransition,
} from "./sponsor-obligations.errors.ts";
export {
  statementsNotFound,
  statementsInvalidTransition,
} from "./statements.errors.ts";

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
