import { Router } from "express";
import brandProfilesRoutes from "./brand-profiles.routes.ts";
import mediaRequestsRoutes from "./media-requests.routes.ts";
import mediaAppearancesRoutes from "./media-appearances.routes.ts";
import briefingsRoutes from "./briefings.routes.ts";
import mediaTrainingRoutes from "./media-training.routes.ts";
import contentCalendarRoutes from "./content-calendar.routes.ts";
import reputationIncidentsRoutes from "./reputation-incidents.routes.ts";
import statementsRoutes from "./statements.routes.ts";
import sponsorObligationsRoutes from "./sponsor-obligations.routes.ts";
import brandPartnershipsRoutes from "./brand-partnerships.routes.ts";
import assetLibraryRoutes from "./asset-library.routes.ts";
import imageRightsConsentsRoutes from "./image-rights-consents.routes.ts";

const router = Router();
router.use("/brand-profiles", brandProfilesRoutes);
router.use("/media-requests", mediaRequestsRoutes);
router.use("/media-appearances", mediaAppearancesRoutes);
router.use("/briefings", briefingsRoutes);
router.use("/media-training", mediaTrainingRoutes);
router.use("/content-calendar", contentCalendarRoutes);
router.use("/reputation-incidents", reputationIncidentsRoutes);
router.use("/statements", statementsRoutes);
router.use("/sponsor-obligations", sponsorObligationsRoutes);
router.use("/brand-partnerships", brandPartnershipsRoutes);
router.use("/asset-library", assetLibraryRoutes);
router.use("/image-rights-consents", imageRightsConsentsRoutes);

export default router;
