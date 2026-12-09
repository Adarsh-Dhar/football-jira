import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/appointments.schemas.ts";
import { controller } from "../controllers/appointments.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AppointmentsRead), validateQuery(listQuerySchema), auditAccess({ action: "appointments.list", resourceType: "appointments" }), controller.list);
router.post("/", requirePermission(Permission.AppointmentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "appointments.create", resourceType: "appointments" }), controller.create);
router.get("/:id", requirePermission(Permission.AppointmentsRead), validateParams(idParamsSchema), auditAccess({ action: "appointments.get", resourceType: "appointments" }), controller.get);
router.patch("/:id", requirePermission(Permission.AppointmentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "appointments.update", resourceType: "appointments" }), controller.update);

export default router;
