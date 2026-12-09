import { Router } from "express";
import itemsRoutes from "./items.routes.ts";
import stockLevelsRoutes from "./stock-levels.routes.ts";
import issuesRoutes from "./issues.routes.ts";
import matchdayKitPlansRoutes from "./matchday-kit-plans.routes.ts";
import readinessChecklistsRoutes from "./readiness-checklists.routes.ts";
import laundryBatchesRoutes from "./laundry-batches.routes.ts";
import repairsRoutes from "./repairs.routes.ts";
import ordersRoutes from "./orders.routes.ts";

const router = Router();
router.use("/items", itemsRoutes);
router.use("/stock-levels", stockLevelsRoutes);
router.use("/issues", issuesRoutes);
router.use("/matchday-kit-plans", matchdayKitPlansRoutes);
router.use("/readiness-checklists", readinessChecklistsRoutes);
router.use("/laundry-batches", laundryBatchesRoutes);
router.use("/repairs", repairsRoutes);
router.use("/orders", ordersRoutes);

export default router;
