import { Router } from "express";
import competitionsRoutes from "./competitions.routes.ts";
import fixturesRoutes from "./fixtures.routes.ts";
import matchweeksRoutes from "./matchweeks.routes.ts";
import matchweekTasksRoutes from "./matchweek-tasks.routes.ts";
import matchweekSignoffsRoutes from "./matchweek-signoffs.routes.ts";
import kickoffChangesRoutes from "./kickoff-changes.routes.ts";
import matchdaySquadsRoutes from "./matchday-squads.routes.ts";
import matchReportsRoutes from "./match-reports.routes.ts";

const router = Router();
router.use("/competitions", competitionsRoutes);
router.use("/fixtures", fixturesRoutes);
router.use("/matchweeks", matchweeksRoutes);
router.use("/matchweek-tasks", matchweekTasksRoutes);
router.use("/matchweek-signoffs", matchweekSignoffsRoutes);
router.use("/kickoff-changes", kickoffChangesRoutes);
router.use("/matchday-squads", matchdaySquadsRoutes);
router.use("/match-reports", matchReportsRoutes);

export default router;
