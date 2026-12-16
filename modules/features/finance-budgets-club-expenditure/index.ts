// finance-budgets-club-expenditure backend module.
//
// This file is the module's entry point. The main server
// mounts the exported router. All module-specific routes,
// middleware, controllers, services, repositories, schemas,
// policies, jobs, events, migrations and tests live inside
// this directory so the module can be built and tested
// independently.
import { Router } from "express";
import routes from "./routes/index.ts";
import {
  errorHandler,
  notFound,
} from "./middleware/index.ts";

import {
  confidentialFieldFilter,
  registerSensitiveFields,
} from "../../shared/permissions/index.ts";

// Confidential field policy for this module. Registered field
// names require "<domain>.restricted.<class>.read" on top of the
// resource read permission; writes are rejected earlier inside
// authenticate() when the principal lacks the grant.
registerSensitiveFields("fin", [
  { field: "amount", cls: "financial" },
  { field: "planned_amount", cls: "financial" },
  { field: "total", cls: "financial" },
  { field: "budget_total", cls: "financial" },
  { field: "committed_amount", cls: "financial" },
  { field: "actual_amount", cls: "financial" },
  { field: "outstanding_amount", cls: "financial" },
  { field: "invoice_total", cls: "financial" },
  { field: "payment_amount", cls: "financial" },
  { field: "contact_email", cls: "personal" },
  { field: "contact_name", cls: "personal" },
]);

const router = Router();

router.use(confidentialFieldFilter("fin"));
router.use(routes);
router.use(notFound);
router.use(errorHandler);

export {
  createFinJobSystem,
  finJobHandlers,
} from "./jobs/index.ts";
export * from "./events/index.ts";
export * from "./utils/index.ts";
export {
  configureFinAccess,
  BudgetLinesService,
  BudgetsService,
  ExpendituresService,
  ExpenseReportsService,
  FinancialReportsService,
  FinancialOverviewService,
  FineFundLedgerService,
  InvoicesService,
  PurchaseRequestsService,
  SuppliersService,
} from "./services/index.ts";

export default router;
