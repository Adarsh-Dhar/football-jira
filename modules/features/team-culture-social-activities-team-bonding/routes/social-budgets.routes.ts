import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/social-budgets.schemas.ts";
import { controller } from "../controllers/social-budgets.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SocialBudgetsRead), validateQuery(listQuerySchema), auditAccess({ action: "social-budgets.list", resourceType: "social-budgets" }), controller.list);
router.post("/", requirePermission(Permission.SocialBudgetsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "social-budgets.create", resourceType: "social-budgets" }), controller.create);
router.get("/:id", requirePermission(Permission.SocialBudgetsRead), validateParams(idParamsSchema), auditAccess({ action: "social-budgets.get", resourceType: "social-budgets" }), controller.get);
router.patch("/:id", requirePermission(Permission.SocialBudgetsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "social-budgets.update", resourceType: "social-budgets" }), controller.update);

export default router;
