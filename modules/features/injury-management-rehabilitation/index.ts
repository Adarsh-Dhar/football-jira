// injury-management-rehabilitation backend module, mounted at
// /modules/injury-management-rehabilitation.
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

// Clinical narrative fields (added as the clinical record grows
// in Phase 02) require an explicit injury.restricted.clinical
// grant on top of the resource read permission.
registerSensitiveFields("injury", [
  { field: "diagnosis", cls: "clinical" },
  { field: "clinical_notes", cls: "clinical" },
  { field: "findings", cls: "clinical" },
  { field: "notes", cls: "clinical" },
]);

const router = Router();

router.use(confidentialFieldFilter("injury"));
router.use(routes);
router.use(notFound);
router.use(errorHandler);

export {
  createInjuryManagementJobSystem,
  injuryManagementJobHandlers,
} from "./jobs/index.ts";
export * from "./events/index.ts";
export * from "./utils/index.ts";
export {
  configureInjuryManagementAccess,
  InjuryService,
  AssessmentService,
  TreatmentPlanService,
  RehabPlanService,
  RehabSessionService,
  MilestoneService,
  TrainingRestrictionService,
  AvailabilityService,
  ReturnToTrainingService,
  ClearanceService,
  StaffAssignmentService,
  ReportService,
} from "./services/index.ts";

export default router;
