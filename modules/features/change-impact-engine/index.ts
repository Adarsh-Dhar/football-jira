// change-impact-engine backend module.
//
// This file is the module's entry point. The main server (../index.ts)
// mounts the exported router at /modules/change-impact-engine. All module-specific
// routes, middleware, controllers, services, repositories, schemas,
// policies, jobs, events, migrations and tests live inside this directory
// so the module can be built and tested independently.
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
  createChangeImpactEngineJobSystem,
  impactJobHandlers,
  impactJobRegistry,
  IMPACT_JOB_COUNT,
} from "./jobs/index.ts";
export * from "./events/index.ts";
export * from "./utils/index.ts";
export * from "./types/index.ts";
export {
  configureChangeImpactAccess,
  ChangeEventService,
  ImpactAssessmentService,
  AffectedModuleService,
  ActionPlanService,
  RuleService,
  WorkflowTemplateService,
  WorkflowRunService,
  ImpactEngineService,
} from "./services/index.ts";
export { migrations } from "./database/migrations/index.ts";
export { seeds, applySeeds } from "./database/seeds/index.ts";
export type { Seed, SeedContext, SeedStatement } from "./database/seeds/index.ts";
export { Permission } from "./policies/permissions.ts";

export default router;
