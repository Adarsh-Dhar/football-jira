import { Router } from "express";
import organisationUnitsRoutes from "./organisation-units.routes.ts";
import rolesRoutes from "./roles.routes.ts";
import roleAssignmentsRoutes from "./role-assignments.routes.ts";
import raciAssignmentsRoutes from "./raci-assignments.routes.ts";
import decisionRightsRoutes from "./decision-rights.routes.ts";
import delegationsRoutes from "./delegations.routes.ts";
import policiesRoutes from "./policies.routes.ts";
import governanceCalendarRoutes from "./governance-calendar.routes.ts";
import boardReportsRoutes from "./board-reports.routes.ts";
import orgChangesRoutes from "./org-changes.routes.ts";

const router = Router();
router.use("/organisation-units", organisationUnitsRoutes);
router.use("/roles", rolesRoutes);
router.use("/role-assignments", roleAssignmentsRoutes);
router.use("/raci-assignments", raciAssignmentsRoutes);
router.use("/decision-rights", decisionRightsRoutes);
router.use("/delegations", delegationsRoutes);
router.use("/policies", policiesRoutes);
router.use("/governance-calendar", governanceCalendarRoutes);
router.use("/board-reports", boardReportsRoutes);
router.use("/org-changes", orgChangesRoutes);

export default router;
