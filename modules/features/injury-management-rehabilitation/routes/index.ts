import { Router } from "express";
import injuriesRoutes from "./injuries.routes.ts";
import assessmentsRoutes from "./assessments.routes.ts";
import treatmentPlansRoutes from "./treatment-plans.routes.ts";
import rehabPlansRoutes from "./rehab-plans.routes.ts";
import rehabSessionsRoutes from "./rehab-sessions.routes.ts";
import milestonesRoutes from "./milestones.routes.ts";
import trainingRestrictionsRoutes from "./training-restrictions.routes.ts";
import availabilityRoutes from "./availability.routes.ts";
import returnToTrainingRoutes from "./return-to-training.routes.ts";
import clearancesRoutes from "./clearances.routes.ts";
import staffAssignmentsRoutes from "./staff-assignments.routes.ts";
import reportsRoutes from "./reports.routes.ts";

const router = Router();
router.use("/injuries", injuriesRoutes);
router.use("/assessments", assessmentsRoutes);
router.use("/treatment-plans", treatmentPlansRoutes);
router.use("/rehab-plans", rehabPlansRoutes);
router.use("/rehab-sessions", rehabSessionsRoutes);
router.use("/milestones", milestonesRoutes);
router.use("/training-restrictions", trainingRestrictionsRoutes);
router.use("/availability", availabilityRoutes);
router.use("/return-to-training", returnToTrainingRoutes);
router.use("/clearances", clearancesRoutes);
router.use("/staff-assignments", staffAssignmentsRoutes);
router.use("/reports", reportsRoutes);

export default router;
