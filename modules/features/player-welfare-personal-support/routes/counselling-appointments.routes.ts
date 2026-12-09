import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/counselling-appointments.schemas.ts";
import { controller } from "../controllers/counselling-appointments.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CounsellingAppointmentsRead), validateQuery(listQuerySchema), auditAccess({ action: "counselling-appointments.list", resourceType: "counselling-appointments" }), controller.list);
router.post("/", requirePermission(Permission.CounsellingAppointmentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "counselling-appointments.create", resourceType: "counselling-appointments" }), controller.create);
router.get("/:id", requirePermission(Permission.CounsellingAppointmentsRead), validateParams(idParamsSchema), auditAccess({ action: "counselling-appointments.get", resourceType: "counselling-appointments" }), controller.get);
router.patch("/:id", requirePermission(Permission.CounsellingAppointmentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "counselling-appointments.update", resourceType: "counselling-appointments" }), controller.update);

export default router;
