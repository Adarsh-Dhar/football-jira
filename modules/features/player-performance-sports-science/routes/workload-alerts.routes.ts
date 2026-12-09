import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/workload-alerts.schemas.ts";
import { controller } from "../controllers/workload-alerts.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.WorkloadAlertsRead), validateQuery(listQuerySchema), auditAccess({ action: "workload-alerts.list", resourceType: "workload-alerts" }), controller.list);
router.post("/", requirePermission(Permission.WorkloadAlertsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "workload-alerts.create", resourceType: "workload-alerts" }), controller.create);
router.get("/:id", requirePermission(Permission.WorkloadAlertsRead), validateParams(idParamsSchema), auditAccess({ action: "workload-alerts.get", resourceType: "workload-alerts" }), controller.get);
router.patch("/:id", requirePermission(Permission.WorkloadAlertsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "workload-alerts.update", resourceType: "workload-alerts" }), controller.update);

export default router;
