import { Router } from "express";
import facilitiesRoutes from "./facilities.routes.ts";
import bookingsRoutes from "./bookings.routes.ts";
import repairRequestsRoutes from "./repair-requests.routes.ts";
import maintenanceSchedulesRoutes from "./maintenance-schedules.routes.ts";
import inspectionsRoutes from "./inspections.routes.ts";
import assetsRoutes from "./assets.routes.ts";
import contractorsRoutes from "./contractors.routes.ts";
import incidentsRoutes from "./incidents.routes.ts";
import cleaningSchedulesRoutes from "./cleaning-schedules.routes.ts";
import vehiclesRoutes from "./vehicles.routes.ts";

const router = Router();
router.use("/facilities", facilitiesRoutes);
router.use("/bookings", bookingsRoutes);
router.use("/repair-requests", repairRequestsRoutes);
router.use("/maintenance-schedules", maintenanceSchedulesRoutes);
router.use("/inspections", inspectionsRoutes);
router.use("/assets", assetsRoutes);
router.use("/contractors", contractorsRoutes);
router.use("/incidents", incidentsRoutes);
router.use("/cleaning-schedules", cleaningSchedulesRoutes);
router.use("/vehicles", vehiclesRoutes);

export default router;
