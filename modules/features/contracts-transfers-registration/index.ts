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

const router = Router();

// Authentication, club context, authorization, validation
// and auditing are enforced inside each domain router so
// every endpoint declares exactly the middleware it needs.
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
