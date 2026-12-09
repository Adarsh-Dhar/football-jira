import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/workflow-templates.schemas.ts";
import { controller } from "../controllers/workflow-templates.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.WorkflowTemplatesRead), validateQuery(listQuerySchema), auditAccess({ action: "workflow-templates.list", resourceType: "workflow-templates" }), controller.list);
router.post("/", requirePermission(Permission.WorkflowTemplatesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "workflow-templates.create", resourceType: "workflow-templates" }), controller.create);
router.get("/:id", requirePermission(Permission.WorkflowTemplatesRead), validateParams(idParamsSchema), auditAccess({ action: "workflow-templates.get", resourceType: "workflow-templates" }), controller.get);
router.patch("/:id", requirePermission(Permission.WorkflowTemplatesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "workflow-templates.update", resourceType: "workflow-templates" }), controller.update);

export default router;
