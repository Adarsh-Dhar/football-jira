import { Router } from "express";
import accessPassesRoutes from "./access-passes.routes.ts";
import visitorsRoutes from "./visitors.routes.ts";
import securityPlansRoutes from "./security-plans.routes.ts";
import incidentsRoutes from "./incidents.routes.ts";
import inspectionsRoutes from "./inspections.routes.ts";
import proceduresRoutes from "./procedures.routes.ts";
import risksRoutes from "./risks.routes.ts";

const router = Router();
router.use("/access-passes", accessPassesRoutes);
router.use("/visitors", visitorsRoutes);
router.use("/security-plans", securityPlansRoutes);
router.use("/incidents", incidentsRoutes);
router.use("/inspections", inspectionsRoutes);
router.use("/procedures", proceduresRoutes);
router.use("/risks", risksRoutes);

export default router;
