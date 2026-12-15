// contracts-transfers-registration backend module, mounted at
// /modules/contracts-transfers-registration.
//
// This file is the module's entry point. The main server
// (../index.ts) mounts the exported router. All module-specific
// routes, middleware, controllers, services, repositories,
// schemas, policies, jobs, events, migrations and tests live
// inside this directory so the module can be built and tested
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
registerSensitiveFields("ctr", [
  { field: "contract_value", cls: "financial" },
  { field: "salary", cls: "financial" },
  { field: "weekly_wage", cls: "financial" },
  { field: "annual_wage", cls: "financial" },
  { field: "bonus", cls: "financial" },
  { field: "signing_bonus", cls: "financial" },
  { field: "agent_fee", cls: "financial" },
  { field: "transfer_fee", cls: "financial" },
  { field: "amount", cls: "financial" },
  { field: "obligation_amount", cls: "financial" },
  { field: "fee", cls: "financial" },
  { field: "personal_email", cls: "employment" },
  { field: "personal_phone", cls: "employment" },
  { field: "personal_address", cls: "employment" },
  { field: "date_of_birth", cls: "employment" },
  { field: "address", cls: "employment" },
  { field: "emergency_contact", cls: "employment" },
  { field: "national_id", cls: "employment" },
  { field: "passport_number", cls: "employment" },
]);

const router = Router();

// Authentication, club context, authorization, validation
// and auditing are enforced inside each domain router so
// every endpoint declares exactly the middleware it needs.
router.use(confidentialFieldFilter("ctr"));
router.use(routes);
router.use(notFound);
router.use(errorHandler);

export {
  createCtrJobSystem,
  ctrJobHandlers,
} from "./jobs/index.ts";
export * from "./events/index.ts";
export * from "./utils/index.ts";
export {
  configureCtrAccess,
  ContractService,
  RenewalService,
  LoanService,
  TransferService,
  RegistrationService,
  TransferWindowService,
  AgentService,
  ObligationService,
  WorkPermitService,
  ContractsPromotionService,
} from "./services/index.ts";

export default router;
