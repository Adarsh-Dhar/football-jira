export { HttpError } from "./app-error.ts";

export {
  FIN_ERROR_CODES,
} from "./error-codes.ts";
export type { FinErrorCode } from "./error-codes.ts";

export {
  ERROR_CATALOGUE,
  catalogueEntry,
} from "./error-catalogue.ts";
export type { ErrorCatalogueEntry } from "./error-catalogue.ts";

export { finError } from "./error-factory.ts";
export type { FinErrorOptions } from "./error-factory.ts";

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
  budgetLinesNotFound,
} from "./budget-lines.errors.ts";
export {
  budgetsNotFound,
  budgetsInvalidTransition,
} from "./budgets.errors.ts";
export {
  expendituresNotFound,
} from "./expenditures.errors.ts";
export {
  expenseReportsNotFound,
  expenseReportsInvalidTransition,
} from "./expense-reports.errors.ts";
export {
  financialReportsNotFound,
  financialReportsInvalidTransition,
} from "./financial-reports.errors.ts";
export {
  fineFundLedgerNotFound,
} from "./fine-fund-ledger.errors.ts";
export {
  invoicesNotFound,
  invoicesInvalidTransition,
} from "./invoices.errors.ts";
export {
  purchaseRequestsNotFound,
  purchaseRequestsInvalidTransition,
} from "./purchase-requests.errors.ts";
export {
  suppliersNotFound,
  suppliersInvalidTransition,
} from "./suppliers.errors.ts";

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
