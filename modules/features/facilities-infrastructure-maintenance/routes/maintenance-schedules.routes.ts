import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/maintenance-schedules.schemas.ts";
import { controller } from "../controllers/maintenance-schedules.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MaintenanceSchedulesRead), validateQuery(listQuerySchema), auditAccess({ action: "maintenance-schedules.list", resourceType: "maintenance-schedules" }), controller.list);
router.post("/", requirePermission(Permission.MaintenanceSchedulesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "maintenance-schedules.create", resourceType: "maintenance-schedules" }), controller.create);
router.get("/:id", requirePermission(Permission.MaintenanceSchedulesRead), validateParams(idParamsSchema), auditAccess({ action: "maintenance-schedules.get", resourceType: "maintenance-schedules" }), controller.get);
router.patch("/:id", requirePermission(Permission.MaintenanceSchedulesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "maintenance-schedules.update", resourceType: "maintenance-schedules" }), controller.update);

export default router;
