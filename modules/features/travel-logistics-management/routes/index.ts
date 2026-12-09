import { Router } from "express";
import tripsRoutes from "./trips.routes.ts";
import itinerariesRoutes from "./itineraries.routes.ts";
import bookingsRoutes from "./bookings.routes.ts";
import travellerManifestRoutes from "./traveller-manifest.routes.ts";
import transfersRoutes from "./transfers.routes.ts";
import equipmentShipmentsRoutes from "./equipment-shipments.routes.ts";
import travelDocumentsRoutes from "./travel-documents.routes.ts";
import disruptionsRoutes from "./disruptions.routes.ts";
import travelSafetyPlansRoutes from "./travel-safety-plans.routes.ts";

const router = Router();
router.use("/trips", tripsRoutes);
router.use("/itineraries", itinerariesRoutes);
router.use("/bookings", bookingsRoutes);
router.use("/traveller-manifest", travellerManifestRoutes);
router.use("/transfers", transfersRoutes);
router.use("/equipment-shipments", equipmentShipmentsRoutes);
router.use("/travel-documents", travelDocumentsRoutes);
router.use("/disruptions", disruptionsRoutes);
router.use("/travel-safety-plans", travelSafetyPlansRoutes);

export default router;
