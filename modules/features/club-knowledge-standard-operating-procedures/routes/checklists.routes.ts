import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/checklists.schemas.ts";
import { controller } from "../controllers/checklists.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ChecklistsRead), validateQuery(listQuerySchema), auditAccess({ action: "checklists.list", resourceType: "checklists" }), controller.list);
router.post("/", requirePermission(Permission.ChecklistsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "checklists.create", resourceType: "checklists" }), controller.create);
router.get("/:id", requirePermission(Permission.ChecklistsRead), validateParams(idParamsSchema), auditAccess({ action: "checklists.get", resourceType: "checklists" }), controller.get);
router.patch("/:id", requirePermission(Permission.ChecklistsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "checklists.update", resourceType: "checklists" }), controller.update);

export default router;
