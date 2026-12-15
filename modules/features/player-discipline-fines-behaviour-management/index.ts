// player-discipline-fines-behaviour-management backend module.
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
registerSensitiveFields("disc", [
  { field: "player_statement", cls: "personal" },
  { field: "respondent_statement", cls: "personal" },
  { field: "appeal_statement", cls: "personal" },
  { field: "grounds", cls: "personal" },
  { field: "incident_details", cls: "personal" },
  { field: "notes", cls: "personal" },
  { field: "statement", cls: "personal" },
  { field: "response", cls: "personal" },
  { field: "reason", cls: "personal" },
]);

const router = Router();

router.use(confidentialFieldFilter("disc"));
router.use(routes);
router.use(notFound);
router.use(errorHandler);

export {
  createDiscJobSystem,
  discJobHandlers,
} from "./jobs/index.ts";
export * from "./events/index.ts";
export * from "./utils/index.ts";
export {
  configureDiscAccess,
  AppealsService,
  CategoriesService,
  ExemptionsService,
  FineFundEntriesService,
  IncidentsService,
  PoliciesService,
  ReportsService,
  SanctionNotificationsService,
  SanctionsService,
} from "./services/index.ts";

export default router;
