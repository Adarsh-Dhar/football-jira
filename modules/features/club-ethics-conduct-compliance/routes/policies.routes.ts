import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/policies.schemas.ts";
import { controller } from "../controllers/policies.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.PoliciesRead), validateQuery(listQuerySchema), auditAccess({ action: "policies.list", resourceType: "policies" }), controller.list);
router.post("/", requirePermission(Permission.PoliciesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "policies.create", resourceType: "policies" }), controller.create);
router.get("/:id", requirePermission(Permission.PoliciesRead), validateParams(idParamsSchema), auditAccess({ action: "policies.get", resourceType: "policies" }), controller.get);
router.patch("/:id", requirePermission(Permission.PoliciesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "policies.update", resourceType: "policies" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.PoliciesApprove), validateParams(idParamsSchema), auditMutation({ action: "policies.approve", resourceType: "policies" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.PoliciesApprove), validateParams(idParamsSchema), auditMutation({ action: "policies.reject", resourceType: "policies" }), controller.reject);

export default router;
