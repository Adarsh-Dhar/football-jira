import { Router } from "express";

import assessmentsRoutes from "./assessments.routes.ts";
import attendanceRoutes from "./attendance.routes.ts";
import coachesRoutes from "./coaches.routes.ts";
import contractsRoutes from "./contracts.routes.ts";
import developmentPlansRoutes from "./development-plans.routes.ts";
import documentsRoutes from "./documents.routes.ts";
import educationRoutes from "./education.routes.ts";
import eventsRoutes from "./events.routes.ts";
import fixturesRoutes from "./fixtures.routes.ts";
import guardianConsentsRoutes from "./guardian-consents.routes.ts";
import guardiansRoutes from "./guardians.routes.ts";
import pathwaysRoutes from "./pathways.routes.ts";
import playersRoutes from "./players.routes.ts";
import placementsRoutes from "./placements.routes.ts";
import registrationsRoutes from "./registrations.routes.ts";
import reportsRoutes from "./reports.routes.ts";
import safeguardingRoutes from "./safeguarding.routes.ts";
import scholarshipsRoutes from "./scholarships.routes.ts";
import teamsRoutes from "./teams.routes.ts";
import trainingSessionsRoutes from "./training-sessions.routes.ts";
import trialsRoutes from "./trials.routes.ts";

const router = Router();

// Each domain router enforces its own authentication,
// club-context, authorization, validation and audit
// middleware. Mount order does not matter because every
// path prefix is distinct.
router.use("/players", playersRoutes);
router.use("/guardians", guardiansRoutes);
router.use("/guardian-consents", guardianConsentsRoutes);
router.use("/teams", teamsRoutes);
router.use("/coaches", coachesRoutes);
router.use("/training-sessions", trainingSessionsRoutes);
router.use("/attendance", attendanceRoutes);
router.use("/development-plans", developmentPlansRoutes);
router.use("/assessments", assessmentsRoutes);
router.use("/trials", trialsRoutes);
router.use("/registrations", registrationsRoutes);
router.use("/contracts", contractsRoutes);
router.use("/pathways", pathwaysRoutes);
router.use("/safeguarding", safeguardingRoutes);
router.use("/documents", documentsRoutes);
router.use("/events", eventsRoutes);
router.use("/reports", reportsRoutes);
router.use("/education", educationRoutes);
router.use("/scholarships", scholarshipsRoutes);
router.use("/placements", placementsRoutes);
router.use("/fixtures", fixturesRoutes);

export default router;
