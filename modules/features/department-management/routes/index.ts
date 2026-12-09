import { Router } from "express";
import departmentsRoutes from "./departments.routes.ts";
import membersRoutes from "./members.routes.ts";
import responsibilitiesRoutes from "./responsibilities.routes.ts";
import objectivesRoutes from "./objectives.routes.ts";
import crossDepartmentRequestsRoutes from "./cross-department-requests.routes.ts";

const router = Router();
router.use("/departments", departmentsRoutes);
router.use("/members", membersRoutes);
router.use("/responsibilities", responsibilitiesRoutes);
router.use("/objectives", objectivesRoutes);
router.use("/cross-department-requests", crossDepartmentRequestsRoutes);

export default router;
