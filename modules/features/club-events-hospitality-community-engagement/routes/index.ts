import { Router } from "express";
import eventsRoutes from "./events.routes.ts";
import registrationsRoutes from "./registrations.routes.ts";
import guestsRoutes from "./guests.routes.ts";
import appearancesRoutes from "./appearances.routes.ts";
import hospitalityPackagesRoutes from "./hospitality-packages.routes.ts";
import partnersRoutes from "./partners.routes.ts";
import expenditureRoutes from "./expenditure.routes.ts";
import eventReportsRoutes from "./event-reports.routes.ts";

const router = Router();
router.use("/events", eventsRoutes);
router.use("/registrations", registrationsRoutes);
router.use("/guests", guestsRoutes);
router.use("/appearances", appearancesRoutes);
router.use("/hospitality-packages", hospitalityPackagesRoutes);
router.use("/partners", partnersRoutes);
router.use("/expenditure", expenditureRoutes);
router.use("/event-reports", eventReportsRoutes);

export default router;
