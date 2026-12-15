// medical-performance-coordination backend module, mounted at
// /modules/medical-performance-coordination.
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
registerSensitiveFields("medp", [
  { field: "clinical_notes", cls: "clinical" },
  { field: "diagnosis", cls: "clinical" },
  { field: "medical_notes", cls: "clinical" },
  { field: "treatment_notes", cls: "clinical" },
  { field: "assessment_notes", cls: "clinical" },
  { field: "findings", cls: "clinical" },
  { field: "restricted_details", cls: "clinical" },
  { field: "clearance_notes", cls: "clinical" },
  { field: "review_notes", cls: "clinical" },
  { field: "notes", cls: "clinical" },
  { field: "welfare_notes", cls: "welfare" },
  { field: "safeguarding_notes", cls: "welfare" },
  { field: "case_notes", cls: "welfare" },
  { field: "wellbeing_notes", cls: "welfare" },
]);

const router = Router();

// Authentication, club context, authorization, validation
// and auditing are enforced inside each domain router so
// every endpoint declares exactly the middleware it needs.
router.use(confidentialFieldFilter("medp"));
router.use(routes);
router.use(notFound);
router.use(errorHandler);

export {
  createMedicalPerformanceJobSystem,
  medicalPerformanceJobHandlers,
} from "./jobs/index.ts";
export * from "./events/index.ts";
export * from "./utils/index.ts";
export {
  configureMedicalPerformanceCoordinationAccess,
  AppointmentService,
  StaffRosterService,
  AvailabilityFeedService,
  ClearanceRequestService,
  ScreeningScheduleService,
  MatchdayCoverService,
  TreatmentRoomService,
  SupplyService,
  SystemLinkService,
  CoordinationTaskService,
  MedicalPromotionService,
} from "./services/index.ts";

export default router;
