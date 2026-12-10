export { HttpError } from "./app-error.ts";

export {
  CTR_ERROR_CODES,
} from "./error-codes.ts";
export type { CtrErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { ctrError } from "./error-factory.ts";
export type { CtrErrorOptions } from "./error-factory.ts";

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
  contractNotFound,
  contractInvalidTransition,
} from "./contract.errors.ts";

export {
  renewalNotFound,
  renewalInvalidTransition,
} from "./renewal.errors.ts";

export {
  loanNotFound,
  loanInvalidTransition,
} from "./loan.errors.ts";

export {
  transferNotFound,
  transferInvalidTransition,
} from "./transfer.errors.ts";

export {
  registrationNotFound,
  registrationInvalidTransition,
} from "./registration.errors.ts";

export {
  transferWindowNotFound,
  transferWindowInvalidTransition,
  transferWindowInvalidDates,
} from "./transfer-window.errors.ts";

export { agentNotFound } from "./agent.errors.ts";

export {
  obligationNotFound,
  obligationInvalidTransition,
} from "./obligation.errors.ts";

export {
  workPermitNotFound,
  workPermitInvalidTransition,
} from "./work-permit.errors.ts";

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
