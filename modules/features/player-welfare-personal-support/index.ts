// player-welfare-personal-support backend module.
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

// Welfare case detail is confidential: summaries and narrative
// fields only leave the backend for principals holding the
// matching welfare.restricted.*.read grant.
registerSensitiveFields("welfare", [
  { field: "support_summary", cls: "welfare" },
  { field: "summary", cls: "welfare" },
  { field: "details", cls: "welfare" },
  { field: "notes", cls: "welfare" },
  { field: "case_notes", cls: "welfare" },
]);

const router = Router();

router.use(confidentialFieldFilter("welfare"));
router.use(routes);
router.use(notFound);
router.use(errorHandler);

export {
  createWelfJobSystem,
  welfJobHandlers,
} from "./jobs/index.ts";
export * from "./events/index.ts";
export * from "./utils/index.ts";
export {
  configureWelfAccess,
  CareerDevelopmentService,
  CheckInsService,
  CounsellingAppointmentsService,
  FamilySupportService,
  FinancialEducationService,
  GrievancesService,
  LanguageSupportService,
  ProfilesService,
  RelocationAssistanceService,
  RetirementTransitionService,
  SupportRequestsService,
  WorkloadConcernsService,
} from "./services/index.ts";

export default router;
