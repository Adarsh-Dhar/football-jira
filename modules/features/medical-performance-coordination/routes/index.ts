import { Router } from "express";
import appointmentsRoutes from "./appointments.routes.ts";
import staffRostersRoutes from "./staff-rosters.routes.ts";
import availabilityFeedRoutes from "./availability-feed.routes.ts";
import clearanceRequestsRoutes from "./clearance-requests.routes.ts";
import screeningSchedulesRoutes from "./screening-schedules.routes.ts";
import matchdayCoverRoutes from "./matchday-cover.routes.ts";
import treatmentRoomsRoutes from "./treatment-rooms.routes.ts";
import suppliesRoutes from "./supplies.routes.ts";
import systemLinksRoutes from "./system-links.routes.ts";
import coordinationTasksRoutes from "./coordination-tasks.routes.ts";

const router = Router();
router.use("/appointments", appointmentsRoutes);
router.use("/staff-rosters", staffRostersRoutes);
router.use("/availability-feed", availabilityFeedRoutes);
router.use("/clearance-requests", clearanceRequestsRoutes);
router.use("/screening-schedules", screeningSchedulesRoutes);
router.use("/matchday-cover", matchdayCoverRoutes);
router.use("/treatment-rooms", treatmentRoomsRoutes);
router.use("/supplies", suppliesRoutes);
router.use("/system-links", systemLinksRoutes);
router.use("/coordination-tasks", coordinationTasksRoutes);

export default router;
