import { Router } from "express";
import messageThreadsRoutes from "./message-threads.routes.ts";
import announcementsRoutes from "./announcements.routes.ts";
import meetingsRoutes from "./meetings.routes.ts";
import actionItemsRoutes from "./action-items.routes.ts";
import sharedDocumentsRoutes from "./shared-documents.routes.ts";
import escalationsRoutes from "./escalations.routes.ts";
import acknowledgementsRoutes from "./acknowledgements.routes.ts";

const router = Router();
router.use("/message-threads", messageThreadsRoutes);
router.use("/announcements", announcementsRoutes);
router.use("/meetings", meetingsRoutes);
router.use("/action-items", actionItemsRoutes);
router.use("/shared-documents", sharedDocumentsRoutes);
router.use("/escalations", escalationsRoutes);
router.use("/acknowledgements", acknowledgementsRoutes);

export default router;
