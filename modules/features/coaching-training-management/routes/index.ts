import { Router } from "express";
import sessionsRoutes from "./sessions.routes.ts";
import sessionPlansRoutes from "./session-plans.routes.ts";
import drillsRoutes from "./drills.routes.ts";
import attendanceRoutes from "./attendance.routes.ts";
import trainingGroupsRoutes from "./training-groups.routes.ts";
import coachAssignmentsRoutes from "./coach-assignments.routes.ts";
import developmentObjectivesRoutes from "./development-objectives.routes.ts";
import trainingProgrammesRoutes from "./training-programmes.routes.ts";
import { Permission } from "../policies/permissions.ts";
import {
  authenticate,
  requireClubContext,
  requirePermission,
} from "../middleware/index.ts";
import { createCalendarProvider } from "../integrations/factory.ts";
import { checkIntegrationsHealth } from "../integrations/health.ts";

const router = Router();

// External integration health: reports provider status without
// failing the module when a provider is unconfigured or degraded.
router.get(
  "/integrations/health",
  authenticate(),
  requireClubContext(),
  requirePermission(Permission.SessionsRead),
  async (_req, res) => {
    res.json({
      data: await checkIntegrationsHealth({
        calendar: createCalendarProvider(),
      }),
    });
  },
);

router.use("/sessions", sessionsRoutes);
router.use("/session-plans", sessionPlansRoutes);
router.use("/drills", drillsRoutes);
router.use("/attendance", attendanceRoutes);
router.use("/training-groups", trainingGroupsRoutes);
router.use("/coach-assignments", coachAssignmentsRoutes);
router.use("/development-objectives", developmentObjectivesRoutes);
router.use("/training-programmes", trainingProgrammesRoutes);

export default router;
