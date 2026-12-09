import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/proposed-actions.schemas.ts";
import { controller } from "../controllers/proposed-actions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ProposedActionsRead), validateQuery(listQuerySchema), auditAccess({ action: "proposed-actions.list", resourceType: "proposed-actions" }), controller.list);
router.post("/", requirePermission(Permission.ProposedActionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "proposed-actions.create", resourceType: "proposed-actions" }), controller.create);
router.get("/:id", requirePermission(Permission.ProposedActionsRead), validateParams(idParamsSchema), auditAccess({ action: "proposed-actions.get", resourceType: "proposed-actions" }), controller.get);
router.patch("/:id", requirePermission(Permission.ProposedActionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "proposed-actions.update", resourceType: "proposed-actions" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.ProposedActionsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "proposed-actions.approve", resourceType: "proposed-actions" }), controller.approve);
router.post("/:id/reject", strictRateLimit, requirePermission(Permission.ProposedActionsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "proposed-actions.reject", resourceType: "proposed-actions" }), controller.reject);

export default router;
