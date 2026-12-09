import { Router } from "express";
import cardEventsRoutes from "./card-events.routes.ts";
import thresholdRulesRoutes from "./threshold-rules.routes.ts";
import suspensionsRoutes from "./suspensions.routes.ts";
import suspensionMatchesRoutes from "./suspension-matches.routes.ts";
import appealsRoutes from "./appeals.routes.ts";
import eligibilityChecksRoutes from "./eligibility-checks.routes.ts";
import internalRestrictionsRoutes from "./internal-restrictions.routes.ts";
import squadAlertsRoutes from "./squad-alerts.routes.ts";
import reportsRoutes from "./reports.routes.ts";

const router = Router();
router.use("/card-events", cardEventsRoutes);
router.use("/threshold-rules", thresholdRulesRoutes);
router.use("/suspensions", suspensionsRoutes);
router.use("/suspension-matches", suspensionMatchesRoutes);
router.use("/appeals", appealsRoutes);
router.use("/eligibility-checks", eligibilityChecksRoutes);
router.use("/internal-restrictions", internalRestrictionsRoutes);
router.use("/squad-alerts", squadAlertsRoutes);
router.use("/reports", reportsRoutes);

export default router;
