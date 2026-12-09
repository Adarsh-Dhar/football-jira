import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/automation-rules.schemas.ts";
import { controller } from "../controllers/automation-rules.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AutomationRulesRead), validateQuery(listQuerySchema), auditAccess({ action: "automation-rules.list", resourceType: "automation-rules" }), controller.list);
router.post("/", requirePermission(Permission.AutomationRulesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "automation-rules.create", resourceType: "automation-rules" }), controller.create);
router.get("/:id", requirePermission(Permission.AutomationRulesRead), validateParams(idParamsSchema), auditAccess({ action: "automation-rules.get", resourceType: "automation-rules" }), controller.get);
router.patch("/:id", requirePermission(Permission.AutomationRulesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "automation-rules.update", resourceType: "automation-rules" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.AutomationRulesApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "automation-rules.approve", resourceType: "automation-rules" }), controller.approve);

export default router;
