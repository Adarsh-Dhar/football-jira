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

const router = Router();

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
