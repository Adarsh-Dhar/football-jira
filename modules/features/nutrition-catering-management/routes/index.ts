import { Router } from "express";
import menusRoutes from "./menus.routes.ts";
import mealPlansRoutes from "./meal-plans.routes.ts";
import dietaryRequirementsRoutes from "./dietary-requirements.routes.ts";
import cateringOrdersRoutes from "./catering-orders.routes.ts";
import matchdayCateringRoutes from "./matchday-catering.routes.ts";
import stockItemsRoutes from "./stock-items.routes.ts";
import supplementApprovalsRoutes from "./supplement-approvals.routes.ts";
import feedbackRoutes from "./feedback.routes.ts";

const router = Router();
router.use("/menus", menusRoutes);
router.use("/meal-plans", mealPlansRoutes);
router.use("/dietary-requirements", dietaryRequirementsRoutes);
router.use("/catering-orders", cateringOrdersRoutes);
router.use("/matchday-catering", matchdayCateringRoutes);
router.use("/stock-items", stockItemsRoutes);
router.use("/supplement-approvals", supplementApprovalsRoutes);
router.use("/feedback", feedbackRoutes);

export default router;
