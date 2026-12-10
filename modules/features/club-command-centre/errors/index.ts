export { HttpError } from "./app-error.ts";

export {
  COMMAND_CENTRE_ERROR_CODES,
} from "./error-codes.ts";
export type { CommandCentreErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export {
  commandCentreError,
} from "./error-factory.ts";
export type { CommandCentreErrorOptions } from "./error-factory.ts";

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
  briefingNotFound,
  invalidBriefingTransition,
} from "./briefing.errors.ts";

export {
  calendarEventNotFound,
  invalidCalendarEventTransition,
  invalidCalendarEventWindow,
} from "./calendar-event.errors.ts";

export {
  notificationNotFound,
  invalidNotificationTransition,
} from "./notification.errors.ts";

export {
  kpiNotFound,
  invalidKpiTransition,
  invalidKpiValue,
} from "./kpi.errors.ts";

export {
  widgetNotFound,
  invalidWidgetTransition,
  invalidWidgetConfig,
} from "./widget.errors.ts";

export {
  reportNotFound,
  invalidReportTransition,
  unsupportedReportType,
  reportGenerationFailed,
} from "./report.errors.ts";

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
