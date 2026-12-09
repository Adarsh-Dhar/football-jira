import { Router } from "express";
import policiesRoutes from "./policies.routes.ts";
import acknowledgementsRoutes from "./acknowledgements.routes.ts";
import declarationsRoutes from "./declarations.routes.ts";
import giftsHospitalityRoutes from "./gifts-hospitality.routes.ts";
import whistleblowingReportsRoutes from "./whistleblowing-reports.routes.ts";
import investigationsRoutes from "./investigations.routes.ts";
import safeguardingCasesRoutes from "./safeguarding-cases.routes.ts";
import integrityReportsRoutes from "./integrity-reports.routes.ts";
import trainingCoursesRoutes from "./training-courses.routes.ts";
import trainingCompletionsRoutes from "./training-completions.routes.ts";
import auditsRoutes from "./audits.routes.ts";
import auditActionsRoutes from "./audit-actions.routes.ts";

const router = Router();
router.use("/policies", policiesRoutes);
router.use("/acknowledgements", acknowledgementsRoutes);
router.use("/declarations", declarationsRoutes);
router.use("/gifts-hospitality", giftsHospitalityRoutes);
router.use("/whistleblowing-reports", whistleblowingReportsRoutes);
router.use("/investigations", investigationsRoutes);
router.use("/safeguarding-cases", safeguardingCasesRoutes);
router.use("/integrity-reports", integrityReportsRoutes);
router.use("/training-courses", trainingCoursesRoutes);
router.use("/training-completions", trainingCompletionsRoutes);
router.use("/audits", auditsRoutes);
router.use("/audit-actions", auditActionsRoutes);

export default router;
