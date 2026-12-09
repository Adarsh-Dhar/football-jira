import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/approvals.schemas.ts";
import { controller } from "../controllers/approvals.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ApprovalsRead), validateQuery(listQuerySchema), auditAccess({ action: "approvals.list", resourceType: "approvals" }), controller.list);
router.post("/", requirePermission(Permission.ApprovalsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "approvals.create", resourceType: "approvals" }), controller.create);
router.get("/:id", requirePermission(Permission.ApprovalsRead), validateParams(idParamsSchema), auditAccess({ action: "approvals.get", resourceType: "approvals" }), controller.get);
router.patch("/:id", requirePermission(Permission.ApprovalsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "approvals.update", resourceType: "approvals" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.ApprovalsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "approvals.approve", resourceType: "approvals" }), controller.approve);
router.post("/:id/reject", strictRateLimit, requirePermission(Permission.ApprovalsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "approvals.reject", resourceType: "approvals" }), controller.reject);

export default router;
