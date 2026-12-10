export { HttpError } from "./app-error.ts";

export {
  KIT_ERROR_CODES,
} from "./error-codes.ts";
export type { KitErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { kitError } from "./error-factory.ts";
export type { KitErrorOptions } from "./error-factory.ts";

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
  issuesNotFound,
  issuesInvalidTransition,
} from "./issues.errors.ts";
export {
  itemsNotFound,
  itemsInvalidTransition,
} from "./items.errors.ts";
export {
  laundryBatchesNotFound,
  laundryBatchesInvalidTransition,
} from "./laundry-batches.errors.ts";
export {
  matchdayKitPlansNotFound,
  matchdayKitPlansInvalidTransition,
} from "./matchday-kit-plans.errors.ts";
export {
  ordersNotFound,
  ordersInvalidTransition,
} from "./orders.errors.ts";
export {
  readinessChecklistsNotFound,
  readinessChecklistsInvalidTransition,
} from "./readiness-checklists.errors.ts";
export {
  repairsNotFound,
  repairsInvalidTransition,
} from "./repairs.errors.ts";
export {
  stockLevelsNotFound,
} from "./stock-levels.errors.ts";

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
