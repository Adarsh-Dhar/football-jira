import { Router } from "express";
import briefingsRoutes from "./briefings.routes.ts";
import calendarEventsRoutes from "./calendar-events.routes.ts";
import notificationsRoutes from "./notifications.routes.ts";
import kpisRoutes from "./kpis.routes.ts";
import widgetsRoutes from "./widgets.routes.ts";
import reportsRoutes from "./reports.routes.ts";

const router = Router();
router.use("/briefings", briefingsRoutes);
router.use("/calendar-events", calendarEventsRoutes);
router.use("/notifications", notificationsRoutes);
router.use("/kpis", kpisRoutes);
router.use("/widgets", widgetsRoutes);
router.use("/reports", reportsRoutes);

export default router;
