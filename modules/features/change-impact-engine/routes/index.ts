import { Router } from "express";
import changeEventsRoutes from "./change-events.routes.ts";
import impactAssessmentsRoutes from "./impact-assessments.routes.ts";
import affectedModulesRoutes from "./affected-modules.routes.ts";
import actionPlansRoutes from "./action-plans.routes.ts";
import rulesRoutes from "./rules.routes.ts";
import workflowTemplatesRoutes from "./workflow-templates.routes.ts";
import workflowRunsRoutes from "./workflow-runs.routes.ts";
import jiraRoutes from "./jira.routes.ts";

const router = Router();
router.use("/change-events", changeEventsRoutes);
router.use("/impact-assessments", impactAssessmentsRoutes);
router.use("/affected-modules", affectedModulesRoutes);
router.use("/action-plans", actionPlansRoutes);
router.use("/rules", rulesRoutes);
router.use("/workflow-templates", workflowTemplatesRoutes);
router.use("/workflow-runs", workflowRunsRoutes);
router.use("/jira", jiraRoutes);

export default router;
