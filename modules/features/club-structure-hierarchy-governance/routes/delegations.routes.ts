import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/delegations.schemas.ts";
import { controller } from "../controllers/delegations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DelegationsRead), validateQuery(listQuerySchema), auditAccess({ action: "delegations.list", resourceType: "delegations" }), controller.list);
router.post("/", requirePermission(Permission.DelegationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "delegations.create", resourceType: "delegations" }), controller.create);
router.get("/:id", requirePermission(Permission.DelegationsRead), validateParams(idParamsSchema), auditAccess({ action: "delegations.get", resourceType: "delegations" }), controller.get);
router.patch("/:id", requirePermission(Permission.DelegationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "delegations.update", resourceType: "delegations" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.DelegationsApprove), validateParams(idParamsSchema), auditMutation({ action: "delegations.approve", resourceType: "delegations" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.DelegationsApprove), validateParams(idParamsSchema), auditMutation({ action: "delegations.reject", resourceType: "delegations" }), controller.reject);

export default router;
