export { HttpError } from "./app-error.ts";

export { DEPT_ERROR_CODES } from "./error-codes.ts";
export type { DeptErrorCode } from "./error-codes.ts";

export { ERROR_CATALOGUE, catalogueEntry } from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { deptError } from "./error-factory.ts";
export type { DeptErrorOptions } from "./error-factory.ts";

export { invalidInput, missingField } from "./validation.errors.ts";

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
  departmentNotFound,
  departmentInvalidStatus,
  departmentArchived,
  departmentHasActiveChildren,
} from "./department.errors.ts";

export {
  memberNotFound,
  duplicateActiveMembership,
  memberInvalidStatus,
  memberDepartmentArchived,
} from "./member.errors.ts";

export {
  responsibilityNotFound,
  responsibilityDepartmentArchived,
} from "./responsibility.errors.ts";

export {
  objectiveNotFound,
  invalidObjectiveTransition,
  objectiveDepartmentArchived,
} from "./objective.errors.ts";

export {
  crossDepartmentRequestNotFound,
  invalidRequestTransition,
  sameDepartmentRequest,
  requestDepartmentUnavailable,
} from "./cross-department-request.errors.ts";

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
