import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/audit-actions.schemas.ts";
import { controller } from "../controllers/audit-actions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AuditActionsRead), validateQuery(listQuerySchema), auditAccess({ action: "audit-actions.list", resourceType: "audit-actions" }), controller.list);
router.post("/", requirePermission(Permission.AuditActionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "audit-actions.create", resourceType: "audit-actions" }), controller.create);
router.get("/:id", requirePermission(Permission.AuditActionsRead), validateParams(idParamsSchema), auditAccess({ action: "audit-actions.get", resourceType: "audit-actions" }), controller.get);
router.patch("/:id", requirePermission(Permission.AuditActionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "audit-actions.update", resourceType: "audit-actions" }), controller.update);

export default router;
