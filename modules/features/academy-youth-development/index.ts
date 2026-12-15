// academy-youth-development backend module.
//
// This file is the module's entry point. The main server (../index.ts)
// mounts the exported router at /modules/academy-youth-development. All module-specific
// routes, middleware, controllers, services, repositories, schemas,
// policies, jobs, events, migrations and tests live inside this directory
// so the module can be built and tested independently.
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
registerSensitiveFields("academy", [
  { field: "safeguarding_details", cls: "safeguarding" },
  { field: "safeguarding_notes", cls: "safeguarding" },
  { field: "incident_details", cls: "safeguarding" },
  { field: "restricted_details", cls: "safeguarding" },
  { field: "case_details", cls: "safeguarding" },
  { field: "action_taken", cls: "safeguarding" },
  { field: "risk_details", cls: "safeguarding" },
  { field: "allegation_details", cls: "safeguarding" },
  { field: "date_of_birth", cls: "personal" },
  { field: "address", cls: "personal" },
  { field: "phone", cls: "personal" },
  { field: "email", cls: "personal" },
  { field: "applicant_email", cls: "personal" },
  { field: "applicant_phone", cls: "personal" },
  { field: "emergency_contact", cls: "personal" },
  { field: "guardian_email", cls: "personal" },
  { field: "guardian_phone", cls: "personal" },
  { field: "medical_notes", cls: "personal" },
  { field: "physical_notes", cls: "personal" },
  { field: "allergies", cls: "personal" },
  { field: "emergency_details", cls: "personal" },
]);

const router = Router();

// Authentication, club context, authorization, validation
// and auditing are enforced inside each domain router so
// every endpoint declares exactly the middleware it needs.
router.use(confidentialFieldFilter("academy"));
router.use(routes);
router.use(notFound);
router.use(errorHandler);

export {
  createAcademyJobSystem,
  academyJobHandlers,
} from "./jobs/index.ts";
export * from "./events/index.ts";
export * from "./utils/index.ts";
export {
  configureAcademyAccess,
  PlayerService,
  GuardianService,
  ConsentService,
} from "./services/index.ts";

export default router;
