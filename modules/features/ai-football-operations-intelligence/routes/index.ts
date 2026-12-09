import { Router } from "express";
import agentsRoutes from "./agents.routes.ts";
import queriesRoutes from "./queries.routes.ts";
import suggestionsRoutes from "./suggestions.routes.ts";
import briefingsRoutes from "./briefings.routes.ts";

const router = Router();
router.use("/agents", agentsRoutes);
router.use("/queries", queriesRoutes);
router.use("/suggestions", suggestionsRoutes);
router.use("/briefings", briefingsRoutes);

export default router;
