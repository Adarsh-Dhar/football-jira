import { Router } from "express";
import accommodationsRoutes from "./accommodations.routes.ts";
import reservationsRoutes from "./reservations.routes.ts";
import roomAllocationsRoutes from "./room-allocations.routes.ts";
import relocationCasesRoutes from "./relocation-cases.routes.ts";
import relocationTasksRoutes from "./relocation-tasks.routes.ts";
import visaApplicationsRoutes from "./visa-applications.routes.ts";
import familyTravelRoutes from "./family-travel.routes.ts";
import housingSupportRoutes from "./housing-support.routes.ts";

const router = Router();
router.use("/accommodations", accommodationsRoutes);
router.use("/reservations", reservationsRoutes);
router.use("/room-allocations", roomAllocationsRoutes);
router.use("/relocation-cases", relocationCasesRoutes);
router.use("/relocation-tasks", relocationTasksRoutes);
router.use("/visa-applications", visaApplicationsRoutes);
router.use("/family-travel", familyTravelRoutes);
router.use("/housing-support", housingSupportRoutes);

export default router;
