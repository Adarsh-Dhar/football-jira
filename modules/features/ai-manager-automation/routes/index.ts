import { Router } from "express";
import automationRulesRoutes from "./automation-rules.routes.ts";
import workflowRunsRoutes from "./workflow-runs.routes.ts";
import proposedActionsRoutes from "./proposed-actions.routes.ts";

const router = Router();
router.use("/automation-rules", automationRulesRoutes);
router.use("/workflow-runs", workflowRunsRoutes);
router.use("/proposed-actions", proposedActionsRoutes);

export default router;
