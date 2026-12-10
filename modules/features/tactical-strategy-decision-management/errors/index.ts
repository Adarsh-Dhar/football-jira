export { HttpError } from "./app-error.ts";

export {
  TACT_ERROR_CODES,
} from "./error-codes.ts";
export type { TactErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { tactError } from "./error-factory.ts";
export type { TactErrorOptions } from "./error-factory.ts";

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
  gamePlanNotFound,
  gamePlanInvalidTransition,
} from "./game-plan.errors.ts";

export {
  formationNotFound,
  formationInvalidStatus,
} from "./formation.errors.ts";

export { setPieceNotFound } from "./set-piece.errors.ts";

export { oppositionAnalysisNotFound } from "./opposition-analysis.errors.ts";

export {
  playerRoleNotFound,
  playerRoleDuplicate,
  playerRolePlanNotEditable,
} from "./player-role.errors.ts";

export {
  lineupNotFound,
  lineupInvalidTransition,
  lineupPlanNotEditable,
} from "./lineup.errors.ts";

export {
  videoSessionNotFound,
  videoSessionInvalidTransition,
} from "./video-session.errors.ts";

export {
  decisionNotFound,
  decisionInvalidTransition,
  decisionNotEditable,
} from "./decision.errors.ts";

export {
  decisionOptionNotFound,
  decisionOptionDecisionLocked,
} from "./decision-option.errors.ts";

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
