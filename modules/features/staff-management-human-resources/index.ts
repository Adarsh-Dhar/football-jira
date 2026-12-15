// staff-management-human-resources backend module.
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
registerSensitiveFields("hr", [
  { field: "salary", cls: "employment" },
  { field: "wage", cls: "employment" },
  { field: "basic_salary", cls: "employment" },
  { field: "contract_type", cls: "employment" },
  { field: "notice_period", cls: "employment" },
  { field: "file_ref", cls: "employment" },
  { field: "storage_key", cls: "employment" },
  { field: "document_key", cls: "employment" },
  { field: "personal_email", cls: "employment" },
  { field: "personal_phone", cls: "employment" },
  { field: "date_of_birth", cls: "employment" },
  { field: "address", cls: "employment" },
  { field: "national_id", cls: "employment" },
  { field: "bank_account", cls: "employment" },
  { field: "tax_id", cls: "employment" },
  { field: "summary", cls: "personal" },
  { field: "grievance_details", cls: "personal" },
  { field: "disciplinary_details", cls: "personal" },
  { field: "review_notes", cls: "personal" },
  { field: "private_notes", cls: "personal" },
  { field: "medical_notes", cls: "personal" },
]);

const router = Router();

router.use(confidentialFieldFilter("hr"));
router.use(routes);
router.use(notFound);
router.use(errorHandler);

export {
  createHrJobSystem,
  hrJobHandlers,
} from "./jobs/index.ts";
export * from "./events/index.ts";
export * from "./utils/index.ts";
export {
  configureHrAccess,
  ContractsService,
  DepartmentTransfersService,
  DisciplinaryCasesService,
  DocumentsService,
  FeedbackService,
  GrievancesService,
  LeaveRequestsService,
  OffboardingTasksService,
  OnboardingTasksService,
  PerformanceReviewsService,
  ShiftsService,
  StaffService,
  TrainingRecordsService,
} from "./services/index.ts";

export default router;
