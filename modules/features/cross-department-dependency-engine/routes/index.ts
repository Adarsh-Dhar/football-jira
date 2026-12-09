import { Router } from "express";
import eventTypesRoutes from "./event-types.routes.ts";
import dependencyRulesRoutes from "./dependency-rules.routes.ts";
import dependenciesRoutes from "./dependencies.routes.ts";
import occurrencesRoutes from "./occurrences.routes.ts";

const router = Router();
router.use("/event-types", eventTypesRoutes);
router.use("/dependency-rules", dependencyRulesRoutes);
router.use("/dependencies", dependenciesRoutes);
router.use("/occurrences", occurrencesRoutes);

export default router;
