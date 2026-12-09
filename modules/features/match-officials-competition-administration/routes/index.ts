import { Router } from "express";
import competitionRegistrationsRoutes from "./competition-registrations.routes.ts";
import matchOfficialsRoutes from "./match-officials.routes.ts";
import correspondenceRoutes from "./correspondence.routes.ts";
import matchDocumentsRoutes from "./match-documents.routes.ts";
import competitionRulesRoutes from "./competition-rules.routes.ts";
import disciplinaryNoticesRoutes from "./disciplinary-notices.routes.ts";
import appealDeadlinesRoutes from "./appeal-deadlines.routes.ts";
import eligibilityChecksRoutes from "./eligibility-checks.routes.ts";
import deadlinesRoutes from "./deadlines.routes.ts";
import adminReportsRoutes from "./admin-reports.routes.ts";

const router = Router();
router.use("/competition-registrations", competitionRegistrationsRoutes);
router.use("/match-officials", matchOfficialsRoutes);
router.use("/correspondence", correspondenceRoutes);
router.use("/match-documents", matchDocumentsRoutes);
router.use("/competition-rules", competitionRulesRoutes);
router.use("/disciplinary-notices", disciplinaryNoticesRoutes);
router.use("/appeal-deadlines", appealDeadlinesRoutes);
router.use("/eligibility-checks", eligibilityChecksRoutes);
router.use("/deadlines", deadlinesRoutes);
router.use("/admin-reports", adminReportsRoutes);

export default router;
