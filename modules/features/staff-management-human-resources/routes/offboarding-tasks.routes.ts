import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/offboarding-tasks.schemas.ts";
import { controller } from "../controllers/offboarding-tasks.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.OffboardingTasksRead), validateQuery(listQuerySchema), auditAccess({ action: "offboarding-tasks.list", resourceType: "offboarding-tasks" }), controller.list);
router.post("/", requirePermission(Permission.OffboardingTasksManage), idempotency(), validateBody(createSchema), auditMutation({ action: "offboarding-tasks.create", resourceType: "offboarding-tasks" }), controller.create);
router.get("/:id", requirePermission(Permission.OffboardingTasksRead), validateParams(idParamsSchema), auditAccess({ action: "offboarding-tasks.get", resourceType: "offboarding-tasks" }), controller.get);
router.patch("/:id", requirePermission(Permission.OffboardingTasksManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "offboarding-tasks.update", resourceType: "offboarding-tasks" }), controller.update);

export default router;
