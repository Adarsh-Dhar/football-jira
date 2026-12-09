// club-knowledge-standard-operating-procedures backend module.
//
// This file is the module's entry point. The main server (../index.ts)
// mounts the exported router at /modules/club-knowledge-standard-operating-procedures. All module-specific
// routes, middleware, controllers, services, repositories, schemas,
// policies, jobs, events, migrations and tests live inside this directory
// so the module can be built and tested independently.
import { Router } from "express";
import routes from "./routes/index.js";

const router = Router();

// Module-wide middleware (authentication, authorization, audit logging,
// request validation, etc.) is registered here before the routes.
router.use(routes);

export default router;
