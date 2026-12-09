import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/rules.schemas.ts";
import { controller } from "../controllers/rules.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RulesRead), validateQuery(listQuerySchema), auditAccess({ action: "rules.list", resourceType: "rules" }), controller.list);
router.post("/", requirePermission(Permission.RulesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "rules.create", resourceType: "rules" }), controller.create);
router.get("/:id", requirePermission(Permission.RulesRead), validateParams(idParamsSchema), auditAccess({ action: "rules.get", resourceType: "rules" }), controller.get);
router.patch("/:id", requirePermission(Permission.RulesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "rules.update", resourceType: "rules" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.RulesApprove), validateParams(idParamsSchema), auditMutation({ action: "rules.approve", resourceType: "rules" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.RulesApprove), validateParams(idParamsSchema), auditMutation({ action: "rules.reject", resourceType: "rules" }), controller.reject);

export default router;
