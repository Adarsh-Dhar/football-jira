import { Router } from "express";
import documentsRoutes from "./documents.routes.ts";
import documentVersionsRoutes from "./document-versions.routes.ts";
import proceduresRoutes from "./procedures.routes.ts";
import checklistsRoutes from "./checklists.routes.ts";
import templatesRoutes from "./templates.routes.ts";
import acknowledgementsRoutes from "./acknowledgements.routes.ts";

const router = Router();
router.use("/documents", documentsRoutes);
router.use("/document-versions", documentVersionsRoutes);
router.use("/procedures", proceduresRoutes);
router.use("/checklists", checklistsRoutes);
router.use("/templates", templatesRoutes);
router.use("/acknowledgements", acknowledgementsRoutes);

export default router;
