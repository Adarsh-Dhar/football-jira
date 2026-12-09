import { Router } from "express";
import gamePlansRoutes from "./game-plans.routes.ts";
import formationsRoutes from "./formations.routes.ts";
import setPiecesRoutes from "./set-pieces.routes.ts";
import oppositionAnalysesRoutes from "./opposition-analyses.routes.ts";
import playerRolesRoutes from "./player-roles.routes.ts";
import lineupsRoutes from "./lineups.routes.ts";
import videoSessionsRoutes from "./video-sessions.routes.ts";
import decisionsRoutes from "./decisions.routes.ts";
import decisionOptionsRoutes from "./decision-options.routes.ts";

const router = Router();
router.use("/game-plans", gamePlansRoutes);
router.use("/formations", formationsRoutes);
router.use("/set-pieces", setPiecesRoutes);
router.use("/opposition-analyses", oppositionAnalysesRoutes);
router.use("/player-roles", playerRolesRoutes);
router.use("/lineups", lineupsRoutes);
router.use("/video-sessions", videoSessionsRoutes);
router.use("/decisions", decisionsRoutes);
router.use("/decision-options", decisionOptionsRoutes);

export default router;
