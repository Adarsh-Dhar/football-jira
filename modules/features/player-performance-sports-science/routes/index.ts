import { Router } from "express";
import gpsImportsRoutes from "./gps-imports.routes.ts";
import trainingLoadsRoutes from "./training-loads.routes.ts";
import workloadAlertsRoutes from "./workload-alerts.routes.ts";
import fitnessTestsRoutes from "./fitness-tests.routes.ts";
import fitnessResultsRoutes from "./fitness-results.routes.ts";
import programmesRoutes from "./programmes.routes.ts";
import objectivesRoutes from "./objectives.routes.ts";
import reviewMeetingsRoutes from "./review-meetings.routes.ts";
import recoveryActivitiesRoutes from "./recovery-activities.routes.ts";
import matchSummariesRoutes from "./match-summaries.routes.ts";

const router = Router();
router.use("/gps-imports", gpsImportsRoutes);
router.use("/training-loads", trainingLoadsRoutes);
router.use("/workload-alerts", workloadAlertsRoutes);
router.use("/fitness-tests", fitnessTestsRoutes);
router.use("/fitness-results", fitnessResultsRoutes);
router.use("/programmes", programmesRoutes);
router.use("/objectives", objectivesRoutes);
router.use("/review-meetings", reviewMeetingsRoutes);
router.use("/recovery-activities", recoveryActivitiesRoutes);
router.use("/match-summaries", matchSummariesRoutes);

export default router;
