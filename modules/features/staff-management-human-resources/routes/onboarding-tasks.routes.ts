import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/onboarding-tasks.schemas.ts";
import { controller } from "../controllers/onboarding-tasks.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.OnboardingTasksRead), validateQuery(listQuerySchema), auditAccess({ action: "onboarding-tasks.list", resourceType: "onboarding-tasks" }), controller.list);
router.post("/", requirePermission(Permission.OnboardingTasksManage), idempotency(), validateBody(createSchema), auditMutation({ action: "onboarding-tasks.create", resourceType: "onboarding-tasks" }), controller.create);
router.get("/:id", requirePermission(Permission.OnboardingTasksRead), validateParams(idParamsSchema), auditAccess({ action: "onboarding-tasks.get", resourceType: "onboarding-tasks" }), controller.get);
router.patch("/:id", requirePermission(Permission.OnboardingTasksManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "onboarding-tasks.update", resourceType: "onboarding-tasks" }), controller.update);

export default router;
