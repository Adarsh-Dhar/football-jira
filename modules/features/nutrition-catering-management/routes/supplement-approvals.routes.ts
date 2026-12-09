import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/supplement-approvals.schemas.ts";
import { controller } from "../controllers/supplement-approvals.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SupplementApprovalsRead), validateQuery(listQuerySchema), auditAccess({ action: "supplement-approvals.list", resourceType: "supplement-approvals" }), controller.list);
router.post("/", requirePermission(Permission.SupplementApprovalsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "supplement-approvals.create", resourceType: "supplement-approvals" }), controller.create);
router.get("/:id", requirePermission(Permission.SupplementApprovalsRead), validateParams(idParamsSchema), auditAccess({ action: "supplement-approvals.get", resourceType: "supplement-approvals" }), controller.get);
router.patch("/:id", requirePermission(Permission.SupplementApprovalsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "supplement-approvals.update", resourceType: "supplement-approvals" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.SupplementApprovalsApprove), validateParams(idParamsSchema), auditMutation({ action: "supplement-approvals.approve", resourceType: "supplement-approvals" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.SupplementApprovalsApprove), validateParams(idParamsSchema), auditMutation({ action: "supplement-approvals.reject", resourceType: "supplement-approvals" }), controller.reject);

export default router;
