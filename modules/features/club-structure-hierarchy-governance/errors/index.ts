export { HttpError } from "./app-error.ts";

export {
  GOV_ERROR_CODES,
} from "./error-codes.ts";
export type { GovErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { govError } from "./error-factory.ts";
export type { GovErrorOptions } from "./error-factory.ts";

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
  boardReportsNotFound,
  boardReportsInvalidTransition,
} from "./board-reports.errors.ts";
export {
  decisionRightsNotFound,
} from "./decision-rights.errors.ts";
export {
  delegationsNotFound,
  delegationsInvalidTransition,
} from "./delegations.errors.ts";
export {
  governanceCalendarNotFound,
  governanceCalendarInvalidTransition,
} from "./governance-calendar.errors.ts";
export {
  orgChangesNotFound,
} from "./org-changes.errors.ts";
export {
  organisationUnitsNotFound,
  organisationUnitsInvalidTransition,
} from "./organisation-units.errors.ts";
export {
  policiesNotFound,
  policiesInvalidTransition,
} from "./policies.errors.ts";
export {
  raciAssignmentsNotFound,
} from "./raci-assignments.errors.ts";
export {
  roleAssignmentsNotFound,
  roleAssignmentsInvalidTransition,
} from "./role-assignments.errors.ts";
export {
  rolesNotFound,
  rolesInvalidTransition,
} from "./roles.errors.ts";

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
