// club-ethics-conduct-compliance backend module.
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
registerSensitiveFields("ethics", [
  { field: "report_details", cls: "safeguarding" },
  { field: "allegation_details", cls: "safeguarding" },
  { field: "case_details", cls: "safeguarding" },
  { field: "investigation_notes", cls: "safeguarding" },
  { field: "whistleblower_details", cls: "safeguarding" },
  { field: "evidence_details", cls: "safeguarding" },
  { field: "safeguarding_details", cls: "safeguarding" },
  { field: "declaration_details", cls: "personal" },
  { field: "disclosure_details", cls: "personal" },
  { field: "conflict_details", cls: "personal" },
  { field: "notes", cls: "personal" },
  { field: "summary", cls: "personal" },
  { field: "statement", cls: "personal" },
]);

const router = Router();

router.use(confidentialFieldFilter("ethics"));
router.use(routes);
router.use(notFound);
router.use(errorHandler);

export {
  createEthicsJobSystem,
  ethicsJobHandlers,
} from "./jobs/index.ts";
export * from "./events/index.ts";
export * from "./utils/index.ts";
export {
  configureEthicsAccess,
  AcknowledgementsService,
  AuditActionsService,
  AuditsService,
  DeclarationsService,
  GiftsHospitalityService,
  IntegrityReportsService,
  InvestigationsService,
  PoliciesService,
  SafeguardingCasesService,
  TrainingCompletionsService,
  TrainingCoursesService,
  WhistleblowingReportsService,
} from "./services/index.ts";

export default router;
