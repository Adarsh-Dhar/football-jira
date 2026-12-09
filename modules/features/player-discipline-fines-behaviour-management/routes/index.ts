import { Router } from "express";
import policiesRoutes from "./policies.routes.ts";
import categoriesRoutes from "./categories.routes.ts";
import incidentsRoutes from "./incidents.routes.ts";
import sanctionsRoutes from "./sanctions.routes.ts";
import sanctionNotificationsRoutes from "./sanction-notifications.routes.ts";
import appealsRoutes from "./appeals.routes.ts";
import exemptionsRoutes from "./exemptions.routes.ts";
import fineFundEntriesRoutes from "./fine-fund-entries.routes.ts";
import reportsRoutes from "./reports.routes.ts";

const router = Router();
router.use("/policies", policiesRoutes);
router.use("/categories", categoriesRoutes);
router.use("/incidents", incidentsRoutes);
router.use("/sanctions", sanctionsRoutes);
router.use("/sanction-notifications", sanctionNotificationsRoutes);
router.use("/appeals", appealsRoutes);
router.use("/exemptions", exemptionsRoutes);
router.use("/fine-fund-entries", fineFundEntriesRoutes);
router.use("/reports", reportsRoutes);

export default router;
