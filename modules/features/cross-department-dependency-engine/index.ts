// cross-department-dependency-engine backend module, mounted
// at /modules/cross-department-dependency-engine.
//
// This file is the module's entry point. The main server
// (../../index.ts) mounts the exported router. All
// module-specific routes, middleware, controllers, services,
// repositories, schemas, policies, jobs, events, migrations
// and tests live inside this directory.
import { Router } from "express";
import routes from "./routes/index.ts";
import {
  errorHandler,
  notFound,
} from "./middleware/index.ts";
import { configureDependencyEngineAccess } from "./services/index.ts";

const router = Router();

// Authentication, club context, authorization, validation
// and auditing are enforced inside each domain router so
// every endpoint declares exactly the middleware it needs.
router.use(routes);
router.use(notFound);
router.use(errorHandler);

// Wire the audit writer into dep_audit_logs. The database
// client is resolved lazily per request, so this is safe even
// though the shared pg pool is configured later by the main
// server's configureDatabase() call.
configureDependencyEngineAccess();

export {
  createDependencyEngineJobSystem,
  dependencyEngineJobHandlers,
} from "./jobs/index.ts";
export * from "./events/index.ts";
export * from "./utils/index.ts";
export {
  configureDependencyEngineAccess,
  EventTypeService,
  DependencyRuleService,
  DependencyService,
  OccurrenceService,
  getEventTypeService,
  getDependencyRuleService,
  getDependencyService,
  getOccurrenceService,
} from "./services/index.ts";
export { dependencyEngineConfig } from "./config/index.ts";

export default router;
