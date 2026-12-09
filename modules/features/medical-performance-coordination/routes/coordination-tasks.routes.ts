import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/coordination-tasks.schemas.ts";
import { controller } from "../controllers/coordination-tasks.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CoordinationTasksRead), validateQuery(listQuerySchema), auditAccess({ action: "coordination-tasks.list", resourceType: "coordination-tasks" }), controller.list);
router.post("/", requirePermission(Permission.CoordinationTasksManage), idempotency(), validateBody(createSchema), auditMutation({ action: "coordination-tasks.create", resourceType: "coordination-tasks" }), controller.create);
router.get("/:id", requirePermission(Permission.CoordinationTasksRead), validateParams(idParamsSchema), auditAccess({ action: "coordination-tasks.get", resourceType: "coordination-tasks" }), controller.get);
router.patch("/:id", requirePermission(Permission.CoordinationTasksManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "coordination-tasks.update", resourceType: "coordination-tasks" }), controller.update);

export default router;
