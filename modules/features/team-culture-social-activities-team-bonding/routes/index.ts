import { Router } from "express";
import eventsRoutes from "./events.routes.ts";
import dinnerPlansRoutes from "./dinner-plans.routes.ts";
import rsvpsRoutes from "./rsvps.routes.ts";
import dietaryRequirementsRoutes from "./dietary-requirements.routes.ts";
import transportRoutes from "./transport.routes.ts";
import expensesRoutes from "./expenses.routes.ts";
import birthdaysRoutes from "./birthdays.routes.ts";
import celebrationsRoutes from "./celebrations.routes.ts";
import feedbackRoutes from "./feedback.routes.ts";
import traditionsRoutes from "./traditions.routes.ts";
import recognitionsRoutes from "./recognitions.routes.ts";
import socialBudgetsRoutes from "./social-budgets.routes.ts";

const router = Router();
router.use("/events", eventsRoutes);
router.use("/dinner-plans", dinnerPlansRoutes);
router.use("/rsvps", rsvpsRoutes);
router.use("/dietary-requirements", dietaryRequirementsRoutes);
router.use("/transport", transportRoutes);
router.use("/expenses", expensesRoutes);
router.use("/birthdays", birthdaysRoutes);
router.use("/celebrations", celebrationsRoutes);
router.use("/feedback", feedbackRoutes);
router.use("/traditions", traditionsRoutes);
router.use("/recognitions", recognitionsRoutes);
router.use("/social-budgets", socialBudgetsRoutes);

export default router;
