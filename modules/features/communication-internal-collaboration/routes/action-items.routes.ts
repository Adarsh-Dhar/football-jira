import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/action-items.schemas.ts";
import { controller } from "../controllers/action-items.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ActionItemsRead), validateQuery(listQuerySchema), auditAccess({ action: "action-items.list", resourceType: "action-items" }), controller.list);
router.post("/", requirePermission(Permission.ActionItemsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "action-items.create", resourceType: "action-items" }), controller.create);
router.get("/:id", requirePermission(Permission.ActionItemsRead), validateParams(idParamsSchema), auditAccess({ action: "action-items.get", resourceType: "action-items" }), controller.get);
router.patch("/:id", requirePermission(Permission.ActionItemsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "action-items.update", resourceType: "action-items" }), controller.update);
router.post("/:id/complete", strictRateLimit, requirePermission(Permission.ActionItemsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "action-items.complete", resourceType: "action-items" }), controller.complete);

export default router;
