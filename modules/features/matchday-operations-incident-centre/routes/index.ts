import { Router } from "express";
import matchdayPlansRoutes from "./matchday-plans.routes.ts";
import checklistItemsRoutes from "./checklist-items.routes.ts";
import incidentsRoutes from "./incidents.routes.ts";
import emergencyProceduresRoutes from "./emergency-procedures.routes.ts";

const router = Router();
router.use("/matchday-plans", matchdayPlansRoutes);
router.use("/checklist-items", checklistItemsRoutes);
router.use("/incidents", incidentsRoutes);
router.use("/emergency-procedures", emergencyProceduresRoutes);

export default router;
