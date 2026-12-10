export { HttpError } from "./app-error.ts";

export {
  NUTR_ERROR_CODES,
} from "./error-codes.ts";
export type { NutrErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { nutrError } from "./error-factory.ts";
export type { NutrErrorOptions } from "./error-factory.ts";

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
  cateringOrdersNotFound,
  cateringOrdersInvalidTransition,
} from "./catering-orders.errors.ts";
export {
  dietaryRequirementsNotFound,
} from "./dietary-requirements.errors.ts";
export {
  feedbackNotFound,
} from "./feedback.errors.ts";
export {
  matchdayCateringNotFound,
  matchdayCateringInvalidTransition,
} from "./matchday-catering.errors.ts";
export {
  mealPlansNotFound,
  mealPlansInvalidTransition,
} from "./meal-plans.errors.ts";
export {
  menusNotFound,
  menusInvalidTransition,
} from "./menus.errors.ts";
export {
  stockItemsNotFound,
} from "./stock-items.errors.ts";
export {
  supplementApprovalsNotFound,
  supplementApprovalsInvalidTransition,
} from "./supplement-approvals.errors.ts";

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
