import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/checklist-items.schemas.ts";
import { controller } from "../controllers/checklist-items.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ChecklistItemsRead), validateQuery(listQuerySchema), auditAccess({ action: "checklist-items.list", resourceType: "checklist-items" }), controller.list);
router.post("/", requirePermission(Permission.ChecklistItemsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "checklist-items.create", resourceType: "checklist-items" }), controller.create);
router.get("/:id", requirePermission(Permission.ChecklistItemsRead), validateParams(idParamsSchema), auditAccess({ action: "checklist-items.get", resourceType: "checklist-items" }), controller.get);
router.patch("/:id", requirePermission(Permission.ChecklistItemsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "checklist-items.update", resourceType: "checklist-items" }), controller.update);
router.post("/:id/complete", strictRateLimit, requirePermission(Permission.ChecklistItemsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "checklist-items.complete", resourceType: "checklist-items" }), controller.complete);

export default router;
