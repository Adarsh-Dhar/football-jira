import { Router } from "express";
import scoutingAssignmentsRoutes from "./scouting-assignments.routes.ts";
import targetsRoutes from "./targets.routes.ts";
import scoutingReportsRoutes from "./scouting-reports.routes.ts";
import shortlistsRoutes from "./shortlists.routes.ts";
import meetingsRoutes from "./meetings.routes.ts";
import approvalsRoutes from "./approvals.routes.ts";
import trialsRoutes from "./trials.routes.ts";
import dueDiligenceRoutes from "./due-diligence.routes.ts";
import medicalRequestsRoutes from "./medical-requests.routes.ts";
import reportsRoutes from "./reports.routes.ts";
import scoutsRoutes from "./scouts.routes.ts";

const router = Router();
router.use("/scouting-assignments", scoutingAssignmentsRoutes);
router.use("/targets", targetsRoutes);
router.use("/scouting-reports", scoutingReportsRoutes);
router.use("/shortlists", shortlistsRoutes);
router.use("/meetings", meetingsRoutes);
router.use("/approvals", approvalsRoutes);
router.use("/trials", trialsRoutes);
router.use("/due-diligence", dueDiligenceRoutes);
router.use("/medical-requests", medicalRequestsRoutes);
router.use("/reports", reportsRoutes);
router.use("/scouts", scoutsRoutes);

export default router;
