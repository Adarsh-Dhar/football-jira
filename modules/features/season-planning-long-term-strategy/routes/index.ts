import { Router } from "express";
import seasonsRoutes from "./seasons.routes.ts";
import objectivesRoutes from "./objectives.routes.ts";
import squadPlansRoutes from "./squad-plans.routes.ts";
import calendarEntriesRoutes from "./calendar-entries.routes.ts";
import budgetPlansRoutes from "./budget-plans.routes.ts";
import reviewsRoutes from "./reviews.routes.ts";
import initiativesRoutes from "./initiatives.routes.ts";

const router = Router();
router.use("/seasons", seasonsRoutes);
router.use("/objectives", objectivesRoutes);
router.use("/squad-plans", squadPlansRoutes);
router.use("/calendar-entries", calendarEntriesRoutes);
router.use("/budget-plans", budgetPlansRoutes);
router.use("/reviews", reviewsRoutes);
router.use("/initiatives", initiativesRoutes);

export default router;
