import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/relocation-tasks.schemas.ts";
import { controller } from "../controllers/relocation-tasks.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RelocationTasksRead), validateQuery(listQuerySchema), auditAccess({ action: "relocation-tasks.list", resourceType: "relocation-tasks" }), controller.list);
router.post("/", requirePermission(Permission.RelocationTasksManage), idempotency(), validateBody(createSchema), auditMutation({ action: "relocation-tasks.create", resourceType: "relocation-tasks" }), controller.create);
router.get("/:id", requirePermission(Permission.RelocationTasksRead), validateParams(idParamsSchema), auditAccess({ action: "relocation-tasks.get", resourceType: "relocation-tasks" }), controller.get);
router.patch("/:id", requirePermission(Permission.RelocationTasksManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "relocation-tasks.update", resourceType: "relocation-tasks" }), controller.update);

export default router;
