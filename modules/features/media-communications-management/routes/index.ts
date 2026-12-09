import { Router } from "express";
import mediaRequestsRoutes from "./media-requests.routes.ts";
import pressConferencesRoutes from "./press-conferences.routes.ts";
import accreditationsRoutes from "./accreditations.routes.ts";
import statementsRoutes from "./statements.routes.ts";

const router = Router();
router.use("/media-requests", mediaRequestsRoutes);
router.use("/press-conferences", pressConferencesRoutes);
router.use("/accreditations", accreditationsRoutes);
router.use("/statements", statementsRoutes);

export default router;
