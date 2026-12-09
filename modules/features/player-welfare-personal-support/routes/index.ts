import { Router } from "express";
import profilesRoutes from "./profiles.routes.ts";
import checkInsRoutes from "./check-ins.routes.ts";
import supportRequestsRoutes from "./support-requests.routes.ts";
import counsellingAppointmentsRoutes from "./counselling-appointments.routes.ts";
import workloadConcernsRoutes from "./workload-concerns.routes.ts";
import familySupportRoutes from "./family-support.routes.ts";
import relocationAssistanceRoutes from "./relocation-assistance.routes.ts";
import languageSupportRoutes from "./language-support.routes.ts";
import financialEducationRoutes from "./financial-education.routes.ts";
import careerDevelopmentRoutes from "./career-development.routes.ts";
import retirementTransitionRoutes from "./retirement-transition.routes.ts";
import grievancesRoutes from "./grievances.routes.ts";

const router = Router();
router.use("/profiles", profilesRoutes);
router.use("/check-ins", checkInsRoutes);
router.use("/support-requests", supportRequestsRoutes);
router.use("/counselling-appointments", counsellingAppointmentsRoutes);
router.use("/workload-concerns", workloadConcernsRoutes);
router.use("/family-support", familySupportRoutes);
router.use("/relocation-assistance", relocationAssistanceRoutes);
router.use("/language-support", languageSupportRoutes);
router.use("/financial-education", financialEducationRoutes);
router.use("/career-development", careerDevelopmentRoutes);
router.use("/retirement-transition", retirementTransitionRoutes);
router.use("/grievances", grievancesRoutes);

export default router;
