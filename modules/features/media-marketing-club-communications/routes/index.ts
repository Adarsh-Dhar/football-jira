import { Router } from "express";
import contentItemsRoutes from "./content-items.routes.ts";
import calendarEntriesRoutes from "./calendar-entries.routes.ts";
import campaignsRoutes from "./campaigns.routes.ts";
import interviewsRoutes from "./interviews.routes.ts";
import productionRequestsRoutes from "./production-requests.routes.ts";
import approvalsRoutes from "./approvals.routes.ts";
import crisisCasesRoutes from "./crisis-cases.routes.ts";
import performanceReportsRoutes from "./performance-reports.routes.ts";

const router = Router();
router.use("/content-items", contentItemsRoutes);
router.use("/calendar-entries", calendarEntriesRoutes);
router.use("/campaigns", campaignsRoutes);
router.use("/interviews", interviewsRoutes);
router.use("/production-requests", productionRequestsRoutes);
router.use("/approvals", approvalsRoutes);
router.use("/crisis-cases", crisisCasesRoutes);
router.use("/performance-reports", performanceReportsRoutes);

export default router;
