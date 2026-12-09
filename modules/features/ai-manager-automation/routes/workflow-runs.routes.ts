import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/workflow-runs.schemas.ts";
import { controller } from "../controllers/workflow-runs.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.WorkflowRunsRead), validateQuery(listQuerySchema), auditAccess({ action: "workflow-runs.list", resourceType: "workflow-runs" }), controller.list);
router.post("/", requirePermission(Permission.WorkflowRunsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "workflow-runs.create", resourceType: "workflow-runs" }), controller.create);
router.get("/:id", requirePermission(Permission.WorkflowRunsRead), validateParams(idParamsSchema), auditAccess({ action: "workflow-runs.get", resourceType: "workflow-runs" }), controller.get);
router.patch("/:id", requirePermission(Permission.WorkflowRunsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "workflow-runs.update", resourceType: "workflow-runs" }), controller.update);

export default router;
