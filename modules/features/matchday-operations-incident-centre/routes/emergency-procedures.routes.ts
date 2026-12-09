import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/emergency-procedures.schemas.ts";
import { controller } from "../controllers/emergency-procedures.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.EmergencyProceduresRead), validateQuery(listQuerySchema), auditAccess({ action: "emergency-procedures.list", resourceType: "emergency-procedures" }), controller.list);
router.post("/", requirePermission(Permission.EmergencyProceduresManage), idempotency(), validateBody(createSchema), auditMutation({ action: "emergency-procedures.create", resourceType: "emergency-procedures" }), controller.create);
router.get("/:id", requirePermission(Permission.EmergencyProceduresRead), validateParams(idParamsSchema), auditAccess({ action: "emergency-procedures.get", resourceType: "emergency-procedures" }), controller.get);
router.patch("/:id", requirePermission(Permission.EmergencyProceduresManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "emergency-procedures.update", resourceType: "emergency-procedures" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.EmergencyProceduresApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "emergency-procedures.approve", resourceType: "emergency-procedures" }), controller.approve);

export default router;
