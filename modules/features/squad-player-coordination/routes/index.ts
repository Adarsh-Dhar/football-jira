import { Router } from "express";
import playersRoutes from "./players.routes.ts";
import squadsRoutes from "./squads.routes.ts";
import membershipsRoutes from "./memberships.routes.ts";
import availabilityRoutes from "./availability.routes.ts";
import selectionsRoutes from "./selections.routes.ts";
import onboardingTasksRoutes from "./onboarding-tasks.routes.ts";
import calendarsRoutes from "./calendars.routes.ts";
import emergencyContactsRoutes from "./emergency-contacts.routes.ts";

const router = Router();
router.use("/players", playersRoutes);
router.use("/squads", squadsRoutes);
router.use("/memberships", membershipsRoutes);
router.use("/availability", availabilityRoutes);
router.use("/selections", selectionsRoutes);
router.use("/onboarding-tasks", onboardingTasksRoutes);
router.use("/calendars", calendarsRoutes);
router.use("/emergency-contacts", emergencyContactsRoutes);

export default router;
