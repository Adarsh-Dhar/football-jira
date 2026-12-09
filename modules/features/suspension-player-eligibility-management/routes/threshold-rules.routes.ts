import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/threshold-rules.schemas.ts";
import { controller } from "../controllers/threshold-rules.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ThresholdRulesRead), validateQuery(listQuerySchema), auditAccess({ action: "threshold-rules.list", resourceType: "threshold-rules" }), controller.list);
router.post("/", requirePermission(Permission.ThresholdRulesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "threshold-rules.create", resourceType: "threshold-rules" }), controller.create);
router.get("/:id", requirePermission(Permission.ThresholdRulesRead), validateParams(idParamsSchema), auditAccess({ action: "threshold-rules.get", resourceType: "threshold-rules" }), controller.get);
router.patch("/:id", requirePermission(Permission.ThresholdRulesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "threshold-rules.update", resourceType: "threshold-rules" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.ThresholdRulesApprove), validateParams(idParamsSchema), auditMutation({ action: "threshold-rules.approve", resourceType: "threshold-rules" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.ThresholdRulesApprove), validateParams(idParamsSchema), auditMutation({ action: "threshold-rules.reject", resourceType: "threshold-rules" }), controller.reject);

export default router;
